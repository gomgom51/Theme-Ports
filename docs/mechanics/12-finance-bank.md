# 12 · Finance, bank, books, net worth

Files: `sim/core.js` (`book`, books, `netWorth`, `creditLimit`, `interestRate`, `SHADOW_LENDER`, `BANK`, `seizureLimit`),
`game.daily/monthly/checkBank/taxWarn`, `actions.borrow/repay`, `sim/loan.js` (free credit below zero, the loan that repays itself), `sim/home.js` (shadow lender; taxes: `taxRate`, `taxDue`, `TAX`),
`sim/trade.js` (cargo loans), `sim/pact.js` (the shareholders' pact: ship limit, bank ceiling, the shareholders' cut),
UI Office → Money (`ui/panel-office.js`; the loan: `ui/loan.js`, the credit contract to sign: `ui/signature.js`), Office → Actionnaires and the meeting (`ui/pact.js`, films `ui/bigboard.js`), results `ui/shipresults.js`
(Fleet → Earnings and resale: goods bought and not yet sold count at their purchase price, `ship.cargo.cost`, not as a
loss, so a ship carrying its own trade cargo doesn't show « −1 908 %/yr » until the sale). Office → Money opens on
the last month in words, then cash and worth (exact figures on hover), the next tax, the bank loan (one bar), the insurance
folded, and the accounts by month or by year (« Par mois », « Par année »: `sim/periods.js`, [18](18-first-game.md)).

## Books (`BOOK_LABELS`)

`book(state, company, amount, category, ship?)` moves cash and records it in `month`, `total` and the
ship's own book (`money` in `sim/format.js` only writes amounts, see [code-health](../code-health.md)). Categories: `fret, negoce, achats, carburant, equipage, exploitation (upkeep +
insurance), siege (large-fleet costs, below), ports (fees, canals, escorts), reparations, sinistres (claims, fines, ransoms), discret
(parcels, dark jobs, bribes), interets (bank interest, cargo loans' interest and fees), impots, rachats, entrepot (home-port warehouse: building, monthly costs, handling), mers (sea dues paid and
shippers' funds received, 0.053 and 0.054 only: the seas were removed in 0.055, the label stays for those saves' books),
actionnaires (the shareholders' cut, a make-good), trident (the prizes of the Seven Seas Trident, [19](19-trident.md)), stock (unsold trade goods, below), divers`. Some flows bypass books on purpose
(ship purchase/sale, borrowing, loan principal).

**Goods not sold yet are worth what they cost, in every account** (owner 2026-12-24: « It doesn't make sense that your goods
are not valued. We already had a fix about that. I don't understand why it was not across the whole game »; since 2026-12-21
only the shareholders' promise counted them). The line `stock` (« Stock de marchandises (variation) ») is not cash: it is the change of
`tradeStock` (trade cargo in the holds, warehouse lots, at the price paid) since the last 1st of the month, kept in
`company.stockMark`. So a purchase leaves the result unchanged, a sale brings its margin, a lost cargo costs its price.
`closeStock` writes it when the month closes (`game.monthly`, before the tax and the shareholders' cut); until then the running month and
the total are read through `bookNow(state, company, 'month' | 'total')`, **never** `company.month` or `company.total` bare. Read by
Office → Résultats and Money, the tax and its warning, the shareholders' monthly cut, the profit promise, `perShip`, the
letters and yearly results, and the computer players' pace. Goods that come with a bought-out company (`stockIn`) raise the
mark, since their price went to the buyout: only their margin counts. A save from before is converted once
(`fillDefaults`): the total, the fiscal year and the losses carried forward take back the goods held on the last 1st; the promised
profit stays the same to the dollar. Contract cargo is not concerned (no purchase price). Not measured.

## Net worth

```
assetWorth = cash + fleetValue (ship values − new-build aid still owed) + cargoValue (traded cargo cost) + depotWorth (warehouse:
           stock at cost + building at half what was paid, data/depot.js) + ordersValue (paid new builds)
         + pendingValue (payments to collect + receivables) − debt − cargoLoans
netWorth = assetWorth + imageValue             (image: honours held, below)
netCash  = cash − debt − cargoLoans            (takeovers are paid from this, never borrowed)
```

Office → Money gives cash (net cash under it when it differs, cargo loans on hover) and net worth in two tiles (`moneyTab` in
`ui/panel-office.js`), then the bank loan as one bar (« The loan on screen » below; the bank debt and the rate were two more tiles until
2026-12-29). They add up with the top bar, whose « emprunté » beside the cash is bank debt + cargo loans (`paintDebt` in `ui/ribbon.js`). Under it (owner's pick
2026-12-29, « so it's helping a bit more »): a bar that fills up to the credit limit and what is left to borrow (`creditRoom`,
the same sum as « il en reste » on the loan's bar), orange from `BANK.near` (85 %) of the limit, the share at which the
important notifications warn too and the loan costs 3 points more, red once the bank lends nothing more. The bubble gives the interest a month (and
why it costs more), the cargo loans
and the limit; a click opens Office → Money. Nothing shows while nothing is owed.

**Image** (owner's pick 2026-12-09, "image also has value"; `imageShare` and `IMAGE` in `sim/honours.js`, `imageValue`
in `sim/core.js`): every honour held (deed, record, misdeed: `honoursHeld`) adds `IMAGE.k` 2 % × n² of the assets, at
most `IMAGE.cap` 50 % (1 honour +2 %, 2 +8 %, 3 +18 %, 4 +32 %, 5 or more +50 %). A lost record or deed takes its share
away. Shown on hover of the net worth in Office → Money and on each rival card.

Net worth (assets + image) drives: takeovers (size rule and price, [14](14-rivalry-takeovers.md)), AI targeting, family-first biggest rival, the ranking and its
history (`recordHistory`). Assets alone drive: office levels (sticky) and the music, the AI's
largest acceptable embargo fine, the money a war room move costs (`warPrice`, 2 % of the target's assets).

## Bank

- **Credit limit** = `creditShare × fleetValue + 25 000 × trust` (`creditLimit`). `creditShare(state, company)` (`sim/core.js`):
  - not blacklisted: `bankShare(company)` = the bank ceiling of the shareholders' pact (`company.pact.bank`: 30 % in the
    starting charter, 40 / 50 / 60 % by tier, see below), or `BANK.lend` (0.6, the rule before the pact) for the shadow
    lender's clients and for a save from before the pact until its first June meeting;
  - blacklisted: the shadow bank, which ignores the pact: `SHADOW_BANK.credit` 40 % of the fleet, `SHADOW_BANK.full`
    60 % for the holder of the misdeed « Ennemi public numéro un » (owner's pick 2026-12-20, « make it 40% and this perk
    will raise it to 60% »; before: the pact's share halved, the whole share for the first company on the blacklist,
    [15](15-victories-honours.md)). Office → Money names it under the bar.
  - plus `PERKS.credit` (10 % of the fleet) for a company with the deed « Sans tache », whatever the lender, above the
    pact's ceiling (`creditBonus` in `sim/perks.js`; owner's pick 2026-12-20). Office → Money says it under the
    credit line; the pact's « Plafond bancaire » shows the ceiling with « +10 % Sans tache » beside it.
- **Interest rate** = `FLAGS[flag].rate` + `(100 − trust)/100 × 6 %` at a regular bank. When the shadow lends (a
  blacklisted company, or a "good" shadow lender, see [03](03-home-ports.md)): the shadow rate (`shadowRate` in `sim/core.js`, owner's picks 2026-12-19: « Put it at 8% for the shadow bank. 35% is
  stupid », « it shouldnt be subject to trust (rather improve with the silver stars of the city) », « start at 10, then 9,
  then 8 then 7 »): `SHADOW_LENDER.rate` 10 % at ✮1, `star` one point less per Mafia star above `from` ✮1 (✮2 9 %,
  ✮3 8 %, ✮4 7 %), no trust term, no blacklist surcharge. The star is the one with the gang of the home city
  (`shadowStar`; a shadow home starts at ✮2, so 9 %); a blacklisted company whose home has no gang reads its best star
  in any gang city. Minus 2 points with the deed
  « Le Juste » (`loanCut`, floor 1 %, [15](15-victories-honours.md)). Charged daily on debt. Before 2026-12-19 the
  shadow added the trust term and +15 points for the blacklist: Lucía, blacklisted with low trust, paid 27-35 %.
- **Heavy debt costs more** (owner's pick 2026-12-29, « heavy debt costs more »; not balance-tested): while bank debt + cargo loans pass
  `BANK.near` (85 %) of the credit limit, the **whole** bank loan costs `BANK.dear` (3 points) more a year; it stops the day it is back under. Every
  lender (the shadow's too) and every company, computers included. `interestRate(company)` is the base rate, never what is charged: read
  `loanRate(state, company, debt?)` (today's debt, or the one about to be owed), `heavyDebt`, `heavyFrom` (the bank debt it starts at) and
  `borrowCost(state, company)(more)` (what borrowing `more` adds a year, the 3 points on the old debt included) in `sim/core.js`. Said before the
  decision (rule 1): orange zone with its rate on the bar, a line in the window that confirms a purchase (`heavyLine` in `ui/shipbuy.js`; the
  broker's card shows the interest a day, which already counts it), the bank option of a trade purchase, the « Borrowed » bubble. Cargo loans keep their own rates.
- **What is left to borrow** = credit limit − bank debt − cargo loans (`creditRoom`, one limit for both since 2026-12-24,
  owner: « If your shareholders limit your financing, why are you still able to get credits to buy goods instead of the
  rest? »). It answers for the bank (`borrow`, `buyingPower`, `coverCash`), for cargo loans (`financedShare`,
  [06](06-trade-tenders-finance.md)) and for the computer players. Being *over* the limit (a claim, `overLimit`; an empty company,
  `checkEmpty`) still reads the bank debt alone: goods on their way pay their own loan back.
- `borrow` up to that room (rounded to 10 k); `repay` from cash.
- **Below zero, the free credit pays first** (`coverCash` in `sim/loan.js`, every day after the interest and the large-fleet costs; owner's pick
  2026-12-29): a player's cash below zero is brought back by borrowing, rounded up to 10 k$, at the loan's rate, while there is room. Note `bankDraw`
  the first day, then silent until the cash has been back above `BANK.lowCash` (`company.creditOn`). Before: 20 % at once, and the bank only drew on the
  credit past `seizureLimit`, so « Repay all » cost an overdraft the next day while millions of credit stayed free. Computers borrow by themselves.
- **Fuel too** (`fuelPurse` in `sim/actions.js`, 2027-01-02, asked by the owner after the comments test): a departure, the pump and a captain's ship may spend the cash plus
  what the bank still lends (`bankLends`); the loan is taken that evening by `coverCash`. Before, « your free credit pays from here » was followed by a ship stuck at the quay for lack of
  money. A full tank nobody asked for (2030 ships on arrival, expert engineers) stays in cash only (`cashOnly`). Repairs, purchases and training still need cash.
- **The loan that repays itself** (`company.autoRepay`: 0 = off, the default, or 1, 2, 3 months; `loansMonthly`, `LOAN` in `sim/loan.js`; owner's pick
  2026-12-29): on the 1st, after the tax and the shareholders' cut, the cash above the kept part repays the loan (note `loanPaid`, a line that does not stop
  time). Kept: that many months of costs (`monthCosts`: 30 × `dayCosts`, last month's books, at least `LOAN.floor` 200 k$) **plus** what was promised to the
  shareholders for June (`promisedCash`), or repaying would break the promise.
- **Overdraft**: what the credit no longer covers costs `BANK.overdraft` (20 %) a year, daily. Your advisor says what to do the day the cash goes
  below zero, covered or not (`dry` in `sim/core.js`) ([15](15-victories-honours.md), `brokeLine`).
- `checkBank` daily (knobs `BANK` in `sim/core.js`): limit = `seizureLimit` = `BANK.limit` (300 000) +
  `BANK.limitFleet` (10 %) × fleetValue. Warning note `banker` at −`BANK.warn` (300 k, with the limit and the notice).
- **Players** (owner's pick 2026-12-04, rules 1 and 2), below −limit:
  1. the credit is used up by then (`coverCash` above);
  2. a notice of `BANK.noticeDays` (14) days, `company.bankNotice` = deadline (note `banker`, office
     scene; countdown in the important notifications). Back above −limit at a daily check clears it;
  3. deadline passed and still below → the bank first has the home-port warehouse's stock sold at market (`liquidateDepot`,
     note `depotBank`, a loss note that stops time, [06](06-trade-tenders-finance.md)); still below → it seizes one ship a day: the cheapest **empty** ship while one is left,
     else the cheapest, sold at 75 % of value (trust −6, −10 more if it carried a contract; stain). Note `bank` carries
     `shipId` (the seizure scene draws that ship from `pastShips`). Traded cargo on a seized ship is lost.
- **Rivals** keep the old rule (balance unchanged): seizure of the cheapest ship the first day below −limit.
- No ship left (after the notice for a player) → **bankruptcy** (company eliminated; a rival that
  spent enough attacking it in the last year is credited with the ruin, `hon.eliminated`).
- **Empty and over its limit** (`checkEmpty` in `sim/game.js`, after `checkBank`, owner's pick 2026-12-20): a company with
  no ship and no ship on order at a yard (`isEmpty` in `core.js`) whose debt is above its credit limit gets
  `BANK.emptyDays` (30) days, for players and computers alike: `company.emptyUntil` = deadline, a news item for everyone,
  a `banker` note for a player and an urgent 🏦 line in the important notifications (« Faillite le … »). Buying or ordering
  a ship, or repaying to the limit, clears it (note « Vos créanciers sont rassurés »). At the deadline the creditors take
  the cash, down to the limit; still above → **bankruptcy** (`onEliminated`, note `bankrupt`). The sale confirm of a
  player's last ship says it beforehand (`lastShipWarn` in `ui/risk.js`: the limit of an empty fleet, `creditLimit(state,
  c, 0)`, is its trust part alone). Why: the v0.055 test kept an empty company in the game for over a year (still paying
  gang contacts, nobody had spent against it so nobody could break it), and « Seul maître à bord » needs every rival out.
- **Time stops on money blows** (`ui/pause.js`): cash falling under `BANK.lowCash` (100 k$) during a tick (not from the
  player's own purchase, made between ticks) sends `lowCash`; fines, seizures, sinking, oil spill and bank notes
  (`LOSS_KINDS`) set `app.moneyHold`: time stops whatever the auto-pause setting, and neither a closing scene
  (`nextScene`) nor the last waiting ship (`autoResume`) restarts it; only the player's ▶ / Space / 1–3 do (the time buttons under a scene count: an explicit pick).
- **Scenes** (`ui/scenes.js`): the warning and the notice play the office scene `banker` (red with anger, pounding
  the desk). The seizure note (`kind: 'bank'`, with `shipId`) plays scene `seizure`: close-up of the same banker on
  the quay snapping the ship's file shut in front of its hull, then the real ship, turned the broker's neutral grey,
  sails off without you while the crew stays on the quay with their kit bags. No chain, padlock or stamp: those mean
  a detention or a confiscation, where the ship stays yours.
- Cargo loans unpaid at 60 days or on a lost ship turn into debt.

**The loan on screen** (`loanBox` in `ui/loan.js`, owner's pick 2026-12-29; it replaces two rows of amounts and two tiles): one bar up to the credit
limit, a brass handle on today's loan. Pull right = borrow, left = repay, by round sums (`STEPS`: 100 k$, more for a large company; arrow keys too); amount, rate, interest a month, what is left and
the cash follow while you pull, nothing is done before the key under the bar. Cargo loans take their share at the left end (brown, hatched), the zone
above 85 % is orange with its rate printed. The pull is `app.form.loanWant`, never saved.
- **Borrowing is signed**: `.btn.sign` is a credit contract on pale blue cheque paper with a fountain pen; once `app.act` has gone through, a copy of it is signed for 1.7 s
  in time with `sons/signature.mp3` (his file; `STROKES` in `ui/signature.js` = the three strokes and when each is heard, change both together). The cash tiles roll only once it has finished. Silent from v0.114 to v0.116: the
  file was in `SAMPLES`, but `play()` in `ui/audio.js` had no line for it. A recorded sound needs both, and `tests/qa-bugs.test.mjs` now checks it.
- **Repaying** is a plain navy key, no sound.
- **« Se rembourse tout seul le 1er »**: the switch and 1 / 2 / 3 months of costs, with the sum kept.

## Taxes

On the 1st of each month (`game.monthly`), `taxDue(state, company)` in `sim/home.js` (the same function the screens read):
tax = `taxRate(company)` × (the month's result − losses carried forward), never below 0. `taxRate` = `FLAGS[flag].tax`
(6 % … 21 %), less the green-city cut for a company based in Auckland, Vancouver or Sydney (`greenTaxCut`,
[03](03-home-ports.md)).

- **Result** = the sum of the month's books, without `rachats` (a company buyout is a purchase, like a ship, which is
  off the books anyway; counted as a loss it would wipe out years of tax) and without `trident` (a prize is not taxed).
- **Losses carried forward** (owner's pick 2026-12-10, `company.taxLoss`): a month with a negative result pays nothing
  and adds its loss to `taxLoss`; the next profitable months deduct it first. Since 2026-12-24 unsold goods count at their price
  (Books, above), so buying alone no longer makes such a loss. Before this, a cargo bought one month
  (`achats`) and sold the next (`negoce`) was taxed on the whole sale: the owner's save lost 4.84 M$ on 1 March 2029
  (Jan −14.1 M$ untaxed, Feb +32.3 M$ taxed in full) instead of 2.72 M$. A save from before the rule starts with last
  month's loss, if any (`fillDefaults`).
- **Shown before it is paid** (rule 1): one line in Office → Money (under the four tiles): « Impôts du 1er avril : environ X, 15 % du bénéfice de ce mois (Y) moins Z de pertes reportées »,
  or why there is none, the rule on hover, in warning colour when it is more than the cash (`taxLine` in `ui/panel-office.js`).
  In the last `TAX.warnDays` (7) days before the 1st, a tax larger than the cash puts a line in the important
  notifications (🏛, `ui/alerts.js`) and sends one note (`taxWarn`, `company.taxWarned` = the date warned; time stops
  if the auto-pause setting is on). A charge of `TAX.note` (500 k$) or more sends a note with its calculation (`tax`,
  « Bureau » opens Finances). Players and rivals pay by the same rule; only players get the notes.

## Costs paid automatically each day

Insurance premium (plan rate × ship value / 365), crew wages (armed guards are paid per voyage at departure, under « equipage »), opex (aged), laid-up
reductions — see [04](04-economy-market.md) and [09](09-sea-risks.md). Large-fleet costs past twelve ships: below.

## Large-fleet costs (« Frais de grande flotte », `FLEET` in `sim/core.js`)

Renamed from « Frais de siège » (head-office costs) on 2026-12-20 (owner: « "Frais de grande flotte" sounds better »);
the book key stays `siege`, the save field `siegeTold`.

Owner's pick 2026-12-08 ("handling 20 ships or more can quickly become a nightmare for a playing human"; rivals were
winning with 21 to 38 ships). Up to `FLEET.free` (12) ships a company pays nothing (14 for the holder of the record
« L'Armada », `PERKS.freeShips` 2 since 2026-12-20: `fleetFree(state, cid)`, [15](15-victories-honours.md)). Each ship beyond costs `FLEET.step`
(250 k$) a month more than the one before: the 13th 250 k$, the 14th 500 k$… so `fleetOverhead(n)` =
step × k (k + 1) / 2 with k = n − 12 (15 ships 1.5 M$ a month, 18 ships 5.25 M$, 20 ships 9 M$). Every ship of the company
counts, laid-up ones included; yard orders count once delivered. Charged each day (a thirtieth) in `game.daily`, booked
under `siege`, for players and rivals alike.

What the player has to learn: twelve ships are free, a bigger fleet is a choice whose price is on every offer. Rule 1,
the cost is shown before every purchase (`ui/fleetcost.js`): two tags at the top of the broker's Used and New tabs (`fleetTags`, sentences on hover) and one line in
Office → Money (`fleetHint`: what the fleet pays, what the next ship would add, counting yard orders), one line in
the inspection window, where the purchase is confirmed, and in the auction room once the next ship is past the twelfth
(`fleetFee`: « Navire n° 14 : + 500 k$ de frais de grande flotte par mois »; not repeated on every card of the list), and the buyout window shows the fleet and its
costs after the buyout (see [14](14-rivalry-takeovers.md)). A company that pays for the first time gets the rule once
as a note (`company.siegeTold`): a save from before the rule with more than twelve ships is told on its first day.

`company.perShip` (monthly, in `game.monthly`) is the moving average of what one ship earns a month, large-fleet costs
and buyouts left out: what a player reads in Office → Résultats before adding a ship, and what the rivals weigh
([16](16-ai.md)). Measured before the build (2026-12-08, `docs/balance/history.md`): rivals' fleets settle at 12 to 13
ships from year 5 with ships twice as big and the same monthly income; a ship earns about 0.4 M$ a month in years 4–6,
0.7 in years 6–8, 1 M$ after, so at 250 k$ the last ship that pays for itself is the 16th or 17th.

## Shareholders' pact (« Pacte des actionnaires », `PACT` in `sim/pact.js`)

Owner's design, 2026-12-19 (thread « Slow early fleet growth with drawbacks »; numbers proposed, NOT measured):
companies reached about 8 ships in year 1 and 12 in year 2, "4 year one seems already quite good", with big drawbacks
rather than a hard block. Every company, human and computer, has a board of shareholders that sets two limits: how many
ships it can run before the board takes a cut, and the bank ceiling. More of either is earned by a promise, judged a
year later. Nothing in it is keyed to the company's size or wealth (rounds 1 and 3 were rejected for favouring the sole
master): the promises are shares of the company's own assets, or reputation points and honours.

- **Fiscal year July to June**; the meeting is held at the end of June (`PACT.month` 6: the first day of July, once June
  is booked, in `pactDaily` called from `game.daily` after `monthly`). The game starts on 1 January.
- **Year 1, the charter** (`PACT.charter` 4 ships, bank ceiling `PACT.floor` 30 % of fleet value). At the end of June of
  year 1 the board introduces itself and asks for the first promise (owner's pick 2026-12-20, "let's start the first
  share holder meeting on year 1"; note `pactMeeting` with `first`, welcome film then the meeting window): limits rise
  from July of year 1, and that promise is judged at the end of June of year 2. Saves from v0.053–v0.055 that had
  already met the board (`stage` `intro`, when year 1 only asked for nothing) sign their first pact at the end of June
  of year 2, as they were told.
- **The meeting** (`meeting`, note `pactMeeting`, window `pactMeeting` in `ui/pact.js`): the verdict on last year's
  promise, then the player picks a kind and a tier for the year ahead, or no promise. A human has `PACT.pickDays` (7)
  days; with no answer, no promise (`pactAuto`). Nothing can be changed during the year (owner: "Player need to play
  safely. Warn them."; the board is "here to make money, not hear excuses").
- **Tiers** (`PACT.tiers`): Prudent +1 ship / ceiling 40 %, Ambitious +2 / 50 %, Bold +3 / 60 %, on top of last year's
  limit.
- **Ships or buyouts, not both** (owner's idea 2026-12-20: « The right to try a buy out is earned during the share holder
  meeting. If you want to buy a company, you need to convince your board first, by delivering. The board will give you
  either boat slots, or buying attempts for next year. Not both. »; `REWARDS`, `pact.reward`): with the promise the
  player picks what it pays in (`.pact-reward` chips « des navires » / « des rachats », `rewardOn` in `ui/pact.js`).
  Ships: the extra ships above, from the signing. Buyouts (`buys`): no extra ship (the limit stays at last year's, and a
  short or broken verdict's ship loss waits for the next ship pact), the bank ceiling of the tier; kept, the next meeting
  grants `PACT.buys` 1 / 2 / 3 buyout attempts by tier (short: one less; broken: none; `buysFor`; `buysFrom` says from which July a first offer is possible: the meeting that judges a takeover promise, or a year after the next meeting when none is signed), stored in `pact.buys`
  on top of those left, and kept until used (owner's pick 2026-12-24; they were lost at the next meeting before). Each takeover offer or claim on a rival uses one, won
  or lost ([14](14-rivalry-takeovers.md)). At the meeting, the verdict says they are handed over when the next promise is
  signed (`grantLine`), and until then the companies page counts them as waiting (`grantedNext`; owner 2026-12-24, « Keep it at the
  signature »: only the words changed). The tab shows « Tentatives de rachat », the promise card and the options table
  show the attempts a tier would give, a rival's pact line shows its attempts or « promet des rachats ». Computer rivals
  without a leader pick buyouts when they are conquerors with a rival at `aiSight` 80 % of the size rule (`aiPick`); the
  brains decide through `reward` ([16](16-ai.md)). Old saves: `reward` 'ships', no attempt until a « rachats » promise is
  judged. No promise: the limit stays, the ceiling falls to 30 %, nothing is judged. Reputation `repHigh` 70+: +1 ship on
  any pact; under `repLow` 30: −1 (never below +0).
- **Four kinds** (`PACT.goal`, by tier): profit 20 / 45 / 75 % of the assets at the start of the year (`assetWorth`, image
  left out); respect +5 / +10 / +15 reputation points, or a level to hold at the end of June, 85 / 90 / 95 (`PACT.hold`),
  for a company already at 80+ (`holdFrom`: from 80 the points land exactly on those levels, so there is no jump, and no
  goal is above the 95 ceiling of a company without deeds; a company still under 85 follows the pace from where it
  started, `from` in `progress`, and its risk tag reads where another year like the last one would take it); dividend
  5 / 10 / 20 % of the assets, paid from cash at the meeting (a distribution, outside the books, like a loan repayment); honours 1 / 2 / 3 deeds or misdeeds won during the year (`hon.won`, counted in
  `sim/honours.js`: a deed or misdeed 1, a record 2).
- **Prizes of the Trident** ([19](19-trident.md)): their money is left out of the promise and of the cut (`monthResult`), and a ship won (`ship.gift`)
  is not counted against the ship limit nor sold by the board (`pactShips`); it does count in large-fleet costs.
- **The profit the board reads** (`promiseProfit` in `sim/pact.js`; owner 2026-12-21: « make the benefit estimate,
  taking into account the value of traded goods », at the price paid, picked over today's selling price): the booked
  months (`P.profit`, buyouts left out), where unsold goods count at the price paid like in every account since
  2026-12-24 (`stock` line, « Books » above). A cargo bought in June and sold in July only puts its margin on the new year.
  Live readings (the card, the top-bar pill, the alert, the Office preview at the start of a year) add the current month
  (`bookNow`); booked readings (the March letter's pace, the meeting's verdict and grid, `yearStats`, what computer players
  read) take the closed months. The promise card says what it counts in on the hover of « where you stand » (« Compté dedans : la marchandise achetée et pas
  encore vendue… », `promiseCard` in `ui/pact.js`). Damaged cargo still counts at its full price until sold.
- **Verdicts** (`gradeOf`, `outcome`; on screen `GRADE_NAMES` « tenue », « à la limite », « rompue »: « à la limite »
  since 2026-12-21, owner: « "juste" in french is not the best term. What you mean is "a la limite" »; English
  « borderline »): kept = 100 % (90 % at reputation 70+, `repKept`), the limits stand. Short = 75–99 %
  (`PACT.short`), or one honour short, or within 5 points of the reputation to hold: the limits stand, the next pact gives
  one ship less per tier (`missShips`). Two shorts in a row count as broken. Broken = under 75 %: the ship limit goes back
  to where it was before the pact (`prevLimit`), the next pact gives 1 / 2 / 3 ships less at every tier, by the tier
  that was broken (`brokenShips`: after a broken bold promise, no tier gives a ship the next year unless the reputation
  adds one), and 15 points less ceiling (`missBank`), trust −5 (`brokenTrust`), a news line. Broken twice in a row: under watch (`pact.watch`), the prudent tier
  only at +0 ship, or no promise, until a promise is kept. The ceiling never goes under 30 %. While under watch, the
  board's auditor stands beside the desk in the Office room, writing on a clipboard (owner's pick 2026-12-19: « make him
  stand, taking notes »; drawn by `ui/officeauditor.js`; his place: `watch` in `ui/officerooms.js`); hovering him gives the rule.
- **Signed terms** (`pact.deal`: `ask` what the promise asks, `miss` the ships a broken one costs the next pact): the
  meeting judges what was signed (`goalNow`, `termsOf`), so a change of the numbers never touches a running promise. A
  save from before 2026-12-22 keeps its running promise on the old terms (`fillDefaults`: profit 10 / 25 / 45 %, dividend
  3 / 6 / 10 %, one ship less). The binding-promise question says what breaking it costs before the player signs,
  the ship the board would sell included (below).
- **Make good** (`makeGoodPrice`): a broken profit or dividend promise can be bought back to short at the meeting for the
  missing amount × 1.5 (`makeGood`), booked under `actionnaires`. Respect and honours can't be bought; nothing after a
  short (the second would count as broken anyway).
- **The ship the board sells** (owner's rule 2026-12-23; `saleDue`, `settle`, `boardSales` in `sim/pact.js`): a broken
  promise, not made good, with more ships than the limit it falls back to (`outcome.base`, the « votre limite reviendrait à
  N navires » of every warning): the board sells **one** ship and keeps the whole price, for good (nothing is booked to
  the company, nothing is given back or deducted later). The fleet is counted on the day of the meeting (1 July,
  `pact.open.ships`, read by `meetingShips`): selling during the `pickDays` of the choice changes nothing, selling before
  the meeting avoids it and that price is the player's. Which ship: the player names it in the meeting window
  (`saleBlock` in `ui/pact.js`: one chip per ship, cheapest first, at today's resale price; the one the board would take
  is ticked first); with no answer the board takes the last ship bought (`boardPick`). The named ship is held
  (`pact.sale` = `{ id, name, t }`, `boardHeld`): it finishes what it carries and takes nothing more (`heldWhy`; in
  `acceptContract`, `buyCargo`, `buyDubious`, the warehouse `loadWhy`, black jobs `jobFor` and `acceptBig`; `launch` lets it sail only with cargo on board;
  `sellShip` is refused), and it is sold the first hour it is in port or laid up, free, with empty holds
  (`boardSales`, called every hour by `stepHour` before the ships get new orders; a ship idle in port goes the next
  hour). It leaves the fleet as « vendu par le conseil » at price 0 in `pastShips` (the fleet history says « Vendu par
  le conseil, qui a gardé le prix »), with a news line and, for a player, a `pactSale` note (a toast with the
  Actionnaires button) that give the price the board got (`salePrice`). No trust is lost beyond the broken promise's own
  −5, and no contract is lost: the sale waits for the unloading. A ship that is gone before its sale (sunk, seized,
  company bought) is not replaced, and while one sale waits no second ship is taken. Ships still past the limit after
  the sale pay the shareholders' cut below, as before. Buying past the limit during the year is still allowed and never
  triggers a sale by itself. Not balance-tested.
- **The shareholders' cut** (soft limit, owner's pick): past the limit nothing is blocked, the board takes a share of the
  month's profit before tax (`cutBase`: the month's result as `taxDue` counts it, buyouts left out, minus tax and what
  already went to the shareholders), rising 6 points per extra ship (`PACT.cut`; `cutShare(k)` = 6 % × k (k + 1) / 2:
  6 / 18 / 36 / 60 %, never more than the whole profit). Extra ships are counted as an average over the month
  (`pact.over / pact.days`), booked on the 1st under `actionnaires` (`BOOK_LABELS`, « Part des actionnaires »), left out
  of `company.perShip`. A flat 6 % per ship would have left the best profit about six ships over the limit; the rising
  cut puts it at one or two. Large-fleet costs past twelve ships (above) still apply on top.
- **The bank ceiling is hard**: past it the bank stops lending (nothing is called in, nothing is seized). It counts cargo loans
  too (« prêts sur cargaison compris » on the tab, a rule in the meeting's list).
- **Shadow lender** (embargoed homes, [03](03-home-ports.md)): lends on the old rule, `BANK.lend` 60 % of fleet value +
  trust, whatever the pact (owner: "the shadow banker doesn't care about this change"); the ship limit still applies.
- **Warnings** (rule 1). *The promise grid* (`optionsTable` / `promiseTile` in `ui/pact.js`, the meeting window and
  Office → Actionnaires when no promise runs; owner 2026-12-21: « looks more as an excel spread sheet », « no colors
  helping understanding what should i choose »). The meeting window shows it level first (`stepPicker`, owner's pick
  2026-12-21): « 1. Choisissez votre palier », the three tiers as tabs, each with its four promises as coloured dots, then
  « 2. Votre promesse » with the chosen tier's four tiles; « Tout le tableau » switches to the whole grid and back. The
  Office tab shows the whole grid. One tile per kind × tier, the promised number first and in money (« 5,27
  M$ de bénéfice du 1er juillet au 30 juin (45 % de vos actifs) », « 1,17 M$ versés à la réunion de fin juin »), inside a
  pill in its tier's colour; the row says what the year did, in money for profit and dividend (« cet exercice : 5,90 M$
  de bénéfice »). Each tile is plain, with one coloured tag for what the year would have got (owner 2026-12-21: « remove
  the coloring indeed, and keep only the tag », « The gauge as well »: no tinted tile, no gauge; the level tabs show
  the four tags as coloured chips) (`lastYear` in `sim/pact.js`, the verdict's own
  thresholds; `toneOf` in `ui/pact.js`): « sûr » at `SAFE` 1.5 × the goal or more (one honour or `holdShort` points more;
  for the dividend, net cash must cover 1.5 × too), « à portée » kept, « à la limite » short, « risqué » broken, « très
  risqué » under `FAR` 40 % (two honours short, twice `holdShort` points). The year read is the closed one at the
  meeting, the current one carried to twelve months in the Office tab, whose amounts are worked out on today's assets
  (« montant d'aujourd'hui ») until the meeting fixes them; while a meeting waits, the tab shows the meeting's own grid.
  The tier columns get darker from prudent to bold (owner: « showing the risk by using contrast between the 3 columns »):
  pale blue, blue, night blue with gold, with the ships as pictures (the new ones bright) and « en jeu : N navires », the
  ships a broken promise takes back. `yearStats`: a year shorter than twelve booked months (the first one from January
  to June, the Office preview during the year) is carried to twelve months at the same pace for profit, reputation
  points and honours; last year's profit and cash as a share of today's assets, the base of the new promise (until
  v0.053 the profit was divided by the assets at the start of the closed year, so a company that had grown saw a profit
  promise as safe when it wasn't). Computer players still read `risky` (= not kept), unchanged.
  *Fewer words* (owner's picks 2026-12-29): the shareholders page has three tiles (ships, takeover attempts, next meeting), a fourth in red once you
  are over the limit; what the shareholders take per ship too many is on the hover of « Navires », and at the broker's before you buy; where you stand is written « Actuellement : 5,90 M$ » (« You with a number doesnt mean anything »); what each coloured
  tag means is on its hover, no legend.
  *Following the promise all year* (owner 2026-12-21: « How can i follow up on this promise all year round? »; `track` in
  `sim/pact.js`, `promiseCard` / `trackText` in `ui/pact.js`): Office → Actionnaires shows the promise card, tinted « en
  bonne voie » / « à la limite » / « en retard » (at the year's pace; the dividend against today's cash, amber until
  March), with a gauge, a mark where the promise should be today, and what is left (« il reste 311 k$ à faire en 8 mois,
  environ 39 k$ par mois »). *Fewer lines* (design review of 2027-01-01, « agreed »; seven before): the goal, the gauge, where you stand, « Tenue : 2
  tentatives de rachat » for a takeover promise, « Rompue : … ». « À prévoir fin juin » shows only for a profit that heads for broken (a
  dividend already says what is missing). On hover: the share of the assets, what the mark is, the goods counted in, the whole price of a broken promise. The same line stays in the important notifications all year (`ui/alerts.js`: information
  while on track, to watch when à la limite or behind, urgent when behind in the last quarter), replaced by the amount to
  set aside from March for a money promise. And a box of its own in the top bar (`paintHudPact` in `ui/pact.js`,
  `#hud-pact` in `index.html`, painted by `main.js` with the date; owner 2026-12-21: « the goal of this value under the
  date is to know: what did i chose? and how far from it I am »; 2026-12-23: « Profit promise should have his own
  encapsualtion »): the kind (« Promesse de bénéfice ») and the tier in its colours, where the promise stands on black
  tiles against its printed goal (« 2,62 M$ sur 5,27 M$ »), over a thin bar green, amber or red like the card; while a
  meeting waits, the box turns over to « Promesse à choisir » in red; a click opens Office → Actionnaires. Board letters at 6 and 3 months before the meeting when the promise is
  behind (`PACT.letters`, note `pactLetter`, letter film). The important notifications also hold a meeting waiting for
  an answer and a fleet past the limit.
  *The ship a broken promise would cost* (rule 1: said before the decision, with the way out). `missText(state, c)`, the
  hover of the promise card's line « Rompue : limite de 4 navires (au-delà, le conseil en vend un), confiance −5 », and a sentence of both letters and of the important notifications when the
  promise is not on track, ends with it: « Avec 8 navires le jour de la réunion, le conseil en vendrait un, celui que
  vous désignerez, et garderait le prix » when today's fleet is above the limit the promise would fall back to, else the
  rule in one sentence (« Avec plus de 4 navires le jour de la réunion… »). The binding-promise question says it for the
  promise being signed. The March letter and the « À prévoir fin juin » notification add `saleWarn` when the promise
  heads for broken with such a fleet, with the way out (« Revenir à 4 navires avant la réunion l'évite »). The board's
  rules (the fold at the bottom of the tab) hold the rule and the three ways to avoid it: keep the promise, make good, or
  be back at that limit before the meeting. At the meeting the block « Le conseil vend un de vos navires et garde le
  prix » sits under the verdict, and the confirm names the ship; ticking the make-good removes the block (the verdict is
  no longer broken). While the named ship waits for its sale, Office → Actionnaires and the important notifications say
  « le conseil vend le X… Il part dès qu'il est au port, cales vides ». With no answer, the `pactAuto` note names the
  ship taken.
- **What the meeting will cost** (owner's ask 2026-12-19, "a warning in march estimating how much the players will have
  to pay. So the player knows how to provision"; `provision` in `sim/pact.js`): for a profit or dividend promise only
  (respect and honours can't be bought), the dividend against today's cash, or the profit carried to twelve months at
  the same pace (booked months only), with the verdict it heads for (two shorts in a row included) and the make-good it
  would take. On 1 March (`PACT.provide`) the board writes whatever the pace (note `pactLetter`, letter film); from
  March to the meeting an important-notification line keeps the amount to set aside (the whole dividend, or the
  make-good of a profit heading for broken; red when cash doesn't cover it) in place of the « behind » line; the
  Office → Actionnaires card shows the same « À prévoir fin juin » line all year (`provisionLine` in `ui/pact.js`). Every purchase shows the
  cut the next ship would bring (`ui/fleetcost.js` `fleetFee` / `fleetHint`), the rival card shows a rival's pact and the
  offer window the fleet against the limit (`ui/companyoffer.js`).
- **Old saves** (`legacyPact` in `fillDefaults`): the limit is today's fleet (at least 4) and the bank lends on the old
  rule until the first June meeting, which opens the first pact from there.
- **Computer players**: a rival without a leader (older saves, balance tests) uses `aiPick`: the highest tier it would
  have kept last year, in the kind that suits its leaning (conquering → profit, virtuous → respect, shadow and builder →
  honours), no promise if none; it makes good when it has twice the price in net cash; its fleet stops at `pactRoom`;
  when the board sells one of its ships it names its cheapest (`meeting`). The
  four leaders and the expert players sit through the meeting like a player (it stays open `pickDays` for them) and their
  shipowner picks, keeps the promise and weighs the cut (`pact` in `sim/brains/base.js`, since v0.054, [16](16-ai.md));
  when the board sells one of their ships they name the one that earned them least (`cede`), and that ship's price
  counts in their choice to make good (`makeGood`).
- **Films** (`ui/bigboard.js`, scene `pact`, kinds `welcome`, `kept`, `short`, `broken`, `makegood`, `pick`, `letter`).

What the player has to learn: four ships until the first June; each June, a promise buys more ships and more credit, and a broken
one takes them back, with one ship sold for the board if the fleet is still above the limit that day. Picking a promise
the year just closed would have kept is the safe play; the board says so.

## Rival pressure on finance

None directly since v0.032: the old `bank` attack (credit limit halved) and `payments` attack (a shipper's payments
delayed) were removed with the other dirty tricks. A rival's « Frapper ses affaires » costs money through its hits on your ships
(`sinistres`, under the table) or your freight (`fret`, official), never through your bank or credit. See [14](14-rivalry-takeovers.md).

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Large-fleet costs (owner's pick 2026-12-08, "handling 20 ships or more can quickly become a nightmare for a playing
  human"; mechanics doc 12): twelve ships free, each ship beyond costs 250 k$ a month more than the one before (15 ships
  1.5 M$ a month, 20 ships 9 M$), shown before every purchase (broker, auction, buyout window, Office → Money). The
  fleet-size requirements came down with it: Armada 18 (26 before; owner's pick 2026-12-10: kept 6 months, the whole fleet at work at the same time twice, so it
  can't be bought in a day; 15 since the owner's pick of 2026-12-19, as most games end between years 5 and 10), École de la mer 12 (16); the shadow fleet's ship count (10, was 16) went with the 7-year hold (2026-12-09).
  A human buyer picks which of a bought company's ships to keep, the rest is sold the same day (rule 2). Rivals give
  themselves a ship limit from what one ship earns and trade up instead of adding ships. Lessons (measured): at 100 k$ a
  step a twentieth ship still pays from year 8, so the step must sit near what a mid-game ship earns; any fleet-size
  requirement left above the free ships quietly closes its path (École de la mer at 16 cut reputation wins from 6 to 2
  of 16); a bought fleet turns into cash within two months, so this is not a brake on sole master.
- Shareholders' pact (owner's design and picks 2026-12-19; section above): his idea after three rejected rounds ("make
  some promises to the share holder to get somethings, but would be held accountable the following years. This share
  holder meeting would actually fix the ceiling of the bank, and the max number of ship I can get"); never key the brake
  to money or office level ("All these solutions favor sole master"); the meeting at the end of June ("makes more sense
  with fiscal years, and avoids too many things on jan"); year 1 first only met the board, then (2026-12-20, "The share
  holder slow down is impacting too much") the first promise moved to the end of June of year 1 and the bank ceilings
  rose from 20 / 30 / 45 / 60 % to 30 / 40 / 50 / 60 % ("Let's give a higher number for bank debt", then "No, the best
  should still be 60%": Bold stays at 60 %, only the lower tiers rise; saves keep their tier, `fillDefaults` lifts a
  stored 20 / 30 / 45 % once); promises of respect, not
  reliability ("aligns a lot better with what a respect oriented company would ask for"); a fourth kind, honours (1 record
  = 2 deeds; "It allows late game players to chase something else"; one short = short, "prudent that didn't do anything
  will still work, but i think it's fine"); two shorts in a row = broken; no revising a promise ("NO. Player need to play
  safely. Warn them. Present the shareholders as a stiff organization."); the shadow lender keeps the old rule; soft
  limit (the cut), hard bank ceiling.
- Shareholders' screen (owner 2026-12-21, thread « Make the shareholders screen clearer »): coloured tiles (picked over a
  gauge per promise), money before percentages, the dividend written as an amount (« 608K$ if it was now »), a profit
  promise said as the profit to make from 1 July to 30 June (« Should i make a profit of 2,53M$? »), contrast between
  the three tiers, plain tiles with the risk tag only (no tint, no gauge), the meeting showing the level first, then the promise, with the whole table one click away (« selecting
  the level first, and then the type after, and allowing players to go back and forth, or see the full table », picked
  over the table alone), each promised number in its tier's pill (« the "+15 stars" in Audacieux would be written with dark
  blue background and gold text »), « à la limite » for the short verdict, the promise followed all year, and shown under the date in the top bar
  (« what did i chose? and how far from it I am »).
- The profit promise counts unsold trade goods (owner 2026-12-21, « please make the benefit estimate, taking into
  account the value of traded goods », « It is the shareholder promise »): at the price paid (picked over today's selling
  price: buying is neutral, no margin counted before the sale), in the holds and the warehouse. Every account of the company
  since 2026-12-24 (owner, on the playtest: « change the way goods bought and sold are counted »; « Books » above).
- Harder goals and a broken promise that costs what it promised (owner 2026-12-22, « share holder promises. it's not
  balanced at all »; he picked « Harder goals and both fixes »): in 8 recorded games between computer leaders (v0.058
  rules, 312 company-years, no human) a year's profit reached the old 10 / 25 / 45 % in 88 / 79 / 58 % of years, the
  middle year making 55 % of the assets, so bold asked for less than an ordinary year (the same years would reach 20 / 45 /
  75 % in 83 / 58 / 33 %). A broken bold promise allowed 7 then 6 ships from 4, a kept prudent one 5 then 6: now 7 then 4.
  From 81 to 84 reputation, bold respect asked for more than the 95 ceiling: levels from 80 instead of 85. The bold
  dividend cost about 17 % of a middle year's profit, about 35 % at 20 % of the assets. Honours left alone (too few signed
  to judge). Not measured: computer leaders should promise lower tiers, so fleets and buyouts may come slower.
- The ship the board sells after a broken promise (owner 2026-12-22 and 23, thread « Choose which AI players humans
  face »). His idea: « When the ship limit is actually passed, the shareholders should sell a ship and keep the dividends
  as a provision for next fiscal, no? », then: « the money is kept by shareholders, and does not deduct from any future
  payments; This happens because you failed to deliver. it's a shareholder compensation ». So it is not a provision,
  nothing comes back, and the trigger is a failed promise, not a purchase past the limit. Option he picked on the card
  of 2026-12-23: one ship, named by the player (the other option was every ship above the limit, last bought first).
  Readings he accepted with the proposal, not his own words: it triggers only at the meeting; the fleet is counted
  that day; buying past the limit stays allowed with its monthly cut; computer leaders name their weakest ship. What
  the records of the last leaders' replay said before building (8 games, v0.100 rules, no new run): 72 of 265 promises
  broken, the fleet above the fallen limit after 53 of them (so 53 ships at one each, 149 with every ship above). Not
  balance-tested: one six-year game of four computer companies without leaders, same seed before and after, had fleets
  of 8, 4, 11 and 10 ships before and 8, 3, 9 and 5 after, with 7 ships sold by the board.
- An empty company over its limit goes bankrupt (owner 2026-12-20, « Yes » to « should a company with no ships left and
  debt over its limit go bankrupt? »). Built with the claim's 30 days (« 30 days for everyone », his pick for the claim),
  for players and computers alike; not measured.
- Buyout attempts stay until used (owner's pick 2026-12-24, « Build all five » on the card of the balance check). In the
  28 games of the check where it was counted (v0.103 rules), 108 of the 131 attempts granted ran out in June without an
  offer. A kept « rachats » promise now adds its attempts to
  the ones left; a broken one grants none and takes none back. « Not both » (ships or buyouts) is unchanged. The size rule
  moved the same day, from 2.5 to 2 times ([14](14-rivalry-takeovers.md)).
- The bank loan (owner 2026-12-29: « can someone work on improving banking credit and reimbursing? »): one bar, a loan that repays itself, free credit
  before the 20 % overdraft, and « heavy debt costs more » (picked over the same thing without the 3 points). Borrowing is signed, buying is not: « I would
  probably like the signing buttons to borrow, the ones we dismissed to buy. can you make them look like you are signing a credit contract? », then « we need a
  signing sound » (his recording). « Emprunter X et acheter » stays a buying key: it buys.
- The signed promise (design review of 2027-01-01: « seven lines in Shareholders, with "attempt(s)" in it », « agreed »): four lines and the gauge, six when it also has a price or a takeover to tell, the rest on
  hover, and takeover attempts counted in plain words (`attempts` in `sim/pact.js`).
