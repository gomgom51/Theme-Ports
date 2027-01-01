# 05 · Contracts, shippers, payments, prospecting

Files: `economy.makeContract/refreshContracts/latePenalty`, `actions.checkContract/acceptContract/
abandonContract`, `game.deliverContract`, `sim/clients.js`, `data/clients.js`, `sim/payments.js`,
`sim/prospect.js`, `home.familyContract`, `dark.charityContract`.

## Contract pool (`refreshContracts`, daily)

Per port, three categories with target open counts (`CONTRACT_DENSITY 0.75`):
- normal: `round((3 + 1.7 size) × 0.75)`
- regional (cabotage, ships ≤ 15 000 dwt, destination ≤ 3 200 nm): `round((1 + 0.7 size) × 0.75)`
- big (ships ≥ 50 000 dwt, only ports with ≥ 14 m somewhere): `round(0.6 size × 0.75)`
- giant (owner's pick 2026-12-11, "make giant ships worth buying"): `GIANT.open` (20) cargoes open in the whole world,
  not per port. Each missing one picks a giant model at random (`GIANT_TYPES`: models of `GIANT.ship` 165 000 dwt or
  more = Capesize, VLCC, ULCC, giant container ship), then a port where it loads an export it can deliver somewhere
  (`giantPorts`, weighted by port size × export weights), then `makeContract(…, { giant: id })` with that model as the
  only reference. Its quantity starts above `GIANT.cargo` and above the biggest smaller model that serves the route
  (+1 %), up to 97 % of the giant: a VLCC cargo is more than a Suezmax takes, an ULCC cargo more than a VLCC takes
  (crude from Ras Tanura). Before, the world had about 8 cargoes over 150 000 t open on an ordinary day (an ULCC-size
  one almost never), shared with rivals, and giants sailed loaded a third of the time; with this pool about 23 (daily
  average, two games of 4 months, owner's target "about three times"). Not all 20 slots are open at once: a draw can
  fail (ice, refinery crisis) and refills follow the usual 60 % chance. Counted on `c.giant` (the model id).
- future (`FUTURE_CONTRACTS.perPort` = 1 per exporter of a future good whose year has come, `futureTarget`): a
  future good to one of its `FUTURE_ROUTES` importers, pay × `FUTURE_CONTRACTS.pay` (1.4), `minGen` = the good's year;
  `checkContract` refuses older ships ("Contrat d'avenir : réservé aux navires neufs de N ou plus récents"), the card
  shows an `avenir N` tag. Delivered on time, it counts for the trust bonus (doc 07, `company.futureDone`).

Missing slots are filled (each extra one at 60 % chance unless initial fill). Reserved offers
(loyal partner, family, prospect) are **extra**, not counted against the pool (lesson in `docs/balance/lessons.md`).
(Until 0.054 a sea holder of « Maître des mers » got a second golden roll in its sea's ports and kept that deal 5 days,
`seaDeal`; removed with the seas in 0.055, an old save's kept deal opens to all.)
Expired untaken contracts are dropped. Golden deals are never announced (owner's call: no card, no toast before
being there): they are discovered on the ship sheet's Contracts tab at the port, where the first sight by a ship for which it is golden (below) plays the coin
sound (`gold`, a 1.6 s cut of the author's clip, `sons/pieces-or.mp3`) and blinks the card for 2.4 s
(`goldenFirstSight` in `ui/panel-ship-contracts.js`, remembered in `company.seenOpps['golden:<id>']`). Owner's rule (2026-12-08): a golden deal out of this ship's reach
(listed under « Hors de portée ») neither rings nor blinks and is not marked seen, so it rings the first time a ship
that can take it shows it. Express golden deals
(`GOLDEN_EXPRESS`, a third of them) show an `⏰ express` tag with the minimum speed.

On the ship sheet's Contracts tab (`contractsTab` / `contractCard` in `ui/panel-ship-contracts.js`): the contracts this ship can take
come first, then **one door** (`doorCard`: the best-paid contract closed only by trust, an embargo one last), then the
Prospect card, then « Les N autres cargaisons de ce port », folded (open by itself when none can be taken). The informant
and Mafia banners stay above the list (players would not find them otherwise).

**The card** (owner's pick 2026-12-22, « implement more of those at scale… having the contracts with the reason why you
cannot take it in one line is huge in terms of ui »; the rule for every tile is in [conventions](../conventions.md)):
cargo and tonnes, « current port → destination » with flags (`routeChip(to, { from })`), arrival and deadline; at the
right **the payment in large, in navy** (« because that's what you receive »), then « Marge ≈ … » (« Perte ≈ … » when it loses money) once the
voyage is paid, then the profit per day in grey (owner's order, 2026-12-30; the day before, the per-day figure had been put first and in large
without his asking: « revert it to the old »). Below, **signs
instead of sentences** (`contractSigns`, `sign` / `signBad` in `ui/tile.js`, whole sentence on hover; his line-by-line picks of 2026-12-29):
- **the shipper's logo and name** (`shipperChip` in `ui/payment.js`, logos in `ui/shipperlogo.js`: a plate in the house's colour, his pick
  2026-12-30, also in the office's « Qui vous fait confiance »; « Put the name of the companies … and let us hoover on their names to know if
  there's an issue »): its dot is green (pays on time), amber (late or disputes), red (shaky finances); the hover says which, with the odds
  (`riskSummary`); a green edge for a loyal partner;
- **only what is wrong, or changes a score**: the delay (⏰ days late, 💰 pay lost, 🤝 ▼ points lost, `lateTrust`; « juste à temps » under a day to
  spare), 💚 ▲ or 💔 ▼ (`virtueSign`), non-payment from 1 % up with the sum at stake (`unpaidSign`, `PAY_RISK_SHOWN`), ⚖ embargo
  (`embargoSign`; the fine on hover, [11](11-grey-black-trade.md)), ☣ fragile coast at the destination (`fragileSign`). Days to spare are no longer written (« i dont need the line
  telling me how many days i have to spare »): they are on the deadline's hover. A big risk keeps its words (rule 1).

A fragile coast in the port where the ship waits is said once above the list (`fragileLine`), not on each card. The speed that hull and
engine defects cost is under the condition bar only. Tags kept in the title: golden, express, urgent, avenir, ☣ polluting (with 💔 ▼ for
oil), reserved, and the perks already in the price. The trade tile keeps the same order (sum, for how many tonnes, per day in grey), and 💔 ▼ for oil.
Emergency aid shows its association as the shipper (`associationChip`: logo and name, no dot) and one line, `aidLine`: the aid is already gathered,
the association does not pay for the trip, « Vertu 💚 +6 » if on time. Under embargo it says « embargo : aide permise » instead of the warning
([10](10-world-events.md)). An unpaid delivery opens no payment window. Among the other cargoes of the port (`outRow`) it reads « sans paie », not « 0 $ », and the
hover names the association (`associationTip`).

**A contract this ship cannot take** says why in one line, with the number that is missing: `contractBlock`
(`sim/actions.js`) returns `{ k, text, … }` (`hold`, `size`, `trust`, `port`, `speed`, `range`, `gen`, `client`, `closed`,
`busy`, `gone`); `checkContract` uses the same text, so the button, the list and the port page never disagree. The folded
list groups the cargoes under each reason (`outGroups`), with a count by reason in its header (`blockSummary`: « 11 trop
lourdes · 1 pour une autre sorte de navire »). A lock that opens by playing (trust) shows the gauge and how to open it
(`lockEl`). A contract out of fuel (or battery) range only at the slider's speed stays in the list, after the takeable
ones, with « ⛽ À cette vitesse, son réservoir ne suffit pas : N nœuds au plus pour atteindre … » and, in the place of
« Accepter », a button « Ralentir à N nœuds » that sets the slider (`slowButton`, `topSpeed` in `sim/actions.js`: the fastest slider
step that reaches it; owner's asks 2026-12-14 and 2026-12-22). It is the main button when the deal is good at that speed (`slowWorth`).
A card that warns (embargo, late, a loss) carries the class `wary`: its « Accepter » is not the main button and the guided
game never rings it ([18](18-first-game.md)).

### A golden deal is the best offer (`GOLDEN_LEAD`, owner's pick 2026-12-12)

Owner, after three days of play: « the golden deal is rarely even the best deal offered… just make sure the profit is
outmatched ». Its pay was the usual freight × 1.6–2.2 for its own cargo, never compared with the other offers; any ship
whose hold fitted heard the coins, and a ship much bigger than the cargo carries those tonnes at its own cost, so a
plain contract sized for it often paid more per day. Now:
- **Priced to win** (`keepGoldenAhead` in `sim/economy.js`, run at the end of every `refreshContracts`, so on the day
  it appears and every day it stays open): for its reference ship (`refVoyage`: the cheapest 8-year-old reference
  model that takes the cargo, the one its pay is built on), its profit per day is at least `GOLDEN_LEAD.priced` (50 %)
  above the best other contract open in that port that this model can carry (hold, tonnage, both ports' draught and
  terminals, route; `refPerDay`). Not counted: other golden deals (two would raise each other forever), offers
  reserved for one company (prospecting lead, family first, loyal partner: a player's own lead must not inflate the
  golden deal) and aid. If a better contract appears there while it is open, the shipper raises the golden offer; its
  pay never goes down, and what is signed stays signed. Quick check on three new games (seeds 7, 11): at the start, 3
  of 39 golden deals needed a raise (+3 % to +28 %); for its reference ship a golden deal is usually far ahead already.
- **Gold only where it is true** (`goldenShown`): the ★ tag, the golden card style, the coins and the blink show on a
  ship only if the deal beats every ordinary contract that ship can take in that port by at least `GOLDEN_LEAD.shown`
  (25 %) in profit per day, as the Contracts tab computes it (speed slider, the company's pay factors, its own costs).
  Two golden deals can both be gold. Elsewhere (a ship much bigger than the cargo, one with a better reserved offer,
  out of reach) it is an ordinary card with no sound; its virtue line still says it earns virtue, without
  « en or ». Rough share in three AI games over 200 days (seeds 7, 11, 23; every golden deal × every 8-year-old model
  that can carry it, not a balance run): gold for almost every ship the cargo fills to 60 % or more, about 4 in 5 at
  35–60 %, about 2 in 5 for a ship more than three times the cargo.
  The Vieux briscards advice (`contractOffers` in `sim/intel.js`, field `gold`) runs the same test on the loaded leg
  only, against the other contracts of the same port.

## `makeContract(state, ctx, rng, from, forType?, {regional, big, future})`

1. Seasonal origin must be ice-free for 4 more days.
2. Good: weighted by `exp` (and fitting the forced type / category).
3. Destination: importer of that good, seasonal ports only if open (for an ice-class ship),
   regional ≤ 3 200 nm.
4. Reference ship type: weight `exp(−ln(dwt/lot)²/3)` (big and giant: weight = dwt); `qty = dwt × 0.5–0.97` (giant: from
   the floor above). A model never is the reference for a good it only takes on the side (`ROLL_ON_GOODS`: machines on
   the car carrier's ramps, wind turbine blades on its decks, `refHold`), so that freight stays priced on general cargo,
   container and heavy-lift ships.
5. Cost basis = cheapest **reference voyage** (8-year-old ship of any non-vintage type that fits)
   + origin port fee (`refVoyage`, also the reference ship of a golden deal's lead).
6. Pay:

```
pay = est.total × ballast × margin × riskPremium × giant(GIANT.prime 1.3) × urgent(1.18) × embargo(1.25)
      × reserved(1 + RESERVE_BONUS 0.04) × golden(1.6–2.2) × express(1.15)
golden      = then raised if needed to stay GOLDEN_LEAD.priced ahead of the port's other contracts (above)
giant       = prime de grand volume, on every contract over GIANT.cargo (150 000 t) whatever its pool (`c.giantPay`,
              tag « grand volume +30 % » on the contract card, `giantTag` in ui/panel-ship-tags.js): the shipper saves a
              second ship. Without it a giant was paid its own cost × the same mark-up as a small ship, so its only
              scale bonus was (dwt/12500)^0.05 while it waited longer for cargo.
ballast     = BALLAST (1.8) + (BALLAST_HOLD[hold] − 1) × 1.5        (one-way trades pay more)
margin      = freight[hold]/FREIGHT_NORMAL × U(0.9, 1.12) × (dwt/12500)^0.05
riskPremium = 1 + (70 − clientRel)/300                              (unreliable shippers pay more)
ice contract (end of season, ice class only) × ICE.iceContract (1.3)
```

7. Deadline = `est.days × (urgent 1.12 | 1.35) + 3` days; expiry 4–12 days (golden 2–4).
   **Express golden deal** (a third of golden deals, `GOLDEN_EXPRESS`): deadline `est.days + 3` (no slack: taken
   late, the ship must sail above service speed), pay × 1.15, and the shipper wants a fast ship (below). Shown on
   the card (⏰ express, speed and deadline in the detail).
8. `minSpeed`: containers and reefer need ≥ 90 % of the reference ship's speed; express golden deals ≥ 104 %
   (every type's top speed is 105–113 % of its service speed, so the fastest of each type qualify).
9. `minRep` (trust required) = `clamp((margin − 0.96) × 117 + (pay > 1.5 M$ ? 15) + (urgent ? 5), 0, 75)`. A premium
   offer (`minRep` ≥ 40) follows the order of the seas (fewer when lawless, more when well kept, port offers only, [10](10-world-events.md)).
10. `clientRep` = shipper's own demand: reliability ≥ 85 → 50, ≥ 75 → 40, else 0 (loyal partners exempt).
11. Refinery crisis: oil contracts return null unless embargoed (see [10](10-world-events.md)).

Other contract sources: starter contracts (newGame, `minRep 0`), `familyContract`, prospect
`tailored` contracts, the maritime council's contracts (`councilContract`, `c.council`, and its one confidential cargo `sealedContract`, `c.sealed`: the year after winning Grace's trident, [19](19-trident.md)), charity (aid) contracts, and the special jobs of the order of the seas (`c.special`: danger convoys and
State cargoes, `sim/seajobs.js`, [10](10-world-events.md)), which count neither in a port's quota nor against its golden deals. The first four are made for one ship (or starting model) and pass
`makeContract` a `reach` option that keeps only destinations it reaches in one leg at service speed:
`actions.legInReach` (the `planVoyage` rules: draught, fuel or battery range, closed ports) for a ship,
`economy.serviceRangeNm` for a model with no ship yet. A contract's cargo cannot stop on the way, so a
destination out of range could never be delivered. The general pool keeps far offers (some ship can take them);
the Contracts tab files them under « Hors de portée ».

## Accepting (`checkContract` → `acceptContract`)

Refusals in order: taken; wrong port; **family block**; holds not empty / dark cargo; hold/terminal
mismatch; capacity; **pollution ban** of destination flag; **blacklist** closed port; min speed;
draft at destination; end-of-season ice needs ice class; shipper grudge (denounced); reserved for
someone else; **State cargo** with an active embargo stamp ([10](10-world-events.md)); shipper requirement (`clientRep`, unless loyal or blacklisted in a shady port);
**trust** < `minRep` (waived for blacklisted companies in shady ports); deadline passed; another maritime council contract already aboard (one at a time, [19](19-trident.md)).

The same rules count the contracts "pour ce navire" on each port of the Appareiller list (`departTab` in
`ui/panel-ship-sail.js`, `checkContract` on the ship as if it were empty in that port), plus the contract must still be
on offer when the ship gets there (`expires` ≥ arrival). Before v0.010 that count only checked capacity, draft,
speed and terminals, so it promised contracts the ship would be refused (trust, shipper, ice class) or find gone.

The "réservé pour vous" tag explains its origin (`reservedTip` in `ui/panel-ship-tags.js`): a loyal shipper (freight
+`RESERVE_BONUS`), a prospecting lead (`c.prospect`, freight × `PROSPECT.pay`), a family-first contract (`c.family`,
no trust requirement).

On accept: image shipper factor (`imageFactor`) and trusted carrier (`trustedK`), both fixed at signing, golden-taken note, cargo loaded (taints if embargoed),
loading time, departure queued.

## Emergency abandon (`abandonContract`, owner's pick 2026-12-05)

An emergency push button, never a routine tactic: the same high price every time (`ABANDON` in `sim/clients.js`).
- Only in port, before the ship sails (also while loading, detained or under repair). A ship on standing orders must
  be taken back first, unless its captain is calling (then the button takes it back at no cost, like a manual departure).
- Price: `ABANDON.fee` 100 % of the contract's pay as a penalty to the shipper (`abandonFee`, booked under
  « Sinistres, amendes et indemnités »), trust −`ABANDON.trust` 15 (a wreck with its cargo; it counts as the maximum
  3 slips in reliability, see [13](13-reputation.md)), a stain for the « Sans tache » deed (`onStain`), and the
  shipper refuses the company for `ABANDON.grudgeDays` 180 days with its loyalty back to 0 (`abandonGrudge`; the
  client record keeps `grudgeWhy: 'abandon'` so the refusal says why, `'denonce'` or absent = a denunciation).
- Late delivery always costs less: the late penalty stops at 60 % of the pay (`LATE`, `latePenalty` in `sim/economy.js`), still paid 40 %.
  This keeps the button out of two abuses: dropping a contract that will be very late, and swapping a signed
  contract for a golden deal (pay × 1.6–2.2) found afterwards.
- The cargo goes back to the shipper at the quay: `ABANDON.unloadHours` 12 h of unloading (crew Logisticiens
  shorten it), none if the ship is already busy (detention, repairs). The contract is removed; an embargo stamp
  taken at signing stays.
- Why players need it: a pollution ban or the blacklist that comes after signing makes `planVoyage` refuse the
  contract's destination, so the ship waited with its cargo (forever on the blacklist), and a detained ship with
  contract cargo could not be sold.
- UI (`abandonRow` / `abandonFlow` in `ui/panel-ship-sail.js`): a red text chip « ⚠ Abandonner le contrat… » at the
  bottom of the Appareiller card of a ship loaded for a contract (shown even when the destination is closed), away
  from « Appareiller ». The window (red top edge, `.dialog.urgent`) lists the whole price before the decision
  (rule 1): penalty, trust, the shipper's refusal date, unloading time, and that a late delivery costs less. Its red
  button unlocks after a 3-second countdown (`ABANDON_WAIT`): a countdown and not a long press, which already opens
  tooltips on the tablet build (Design coordination).
- AI: never abandons for profit. It abandons, at the same price, only a contract it can no longer usefully deliver
  (`undeliverable` in `sim/actions.js`: the blacklist closes the destination, or a pollution ban there lasts past
  the point where the late penalty is capped), step 0 of `aiShipIdle`.

## Delivery (`deliverContract`, after unloading)

```
late penalty = min(60 %, 3 %/day late)
perishables late: damage += 4 %/day late
invoiced pay = pay × (1 − penalty) × (1 − min(0.85, damage × 1.15))
```

Then: payment created (collected later), embargo taint on destination, trust (on time: one step toward the trust
target, `onTimeTrust` in `sim/trust.js`, see [13](13-reputation.md); late `−(2 + 10 × penalty)`; damage `−8 × damage`), useful-good virtue,
clean golden-deal virtue, oil virtue loss, charity virtue, shipper loyalty (`noteDelivery`),
honours (`onDelivered`).

## Shippers (`data/clients.js`, `sim/clients.js`)

30 fictional shippers: `goods`, `reliability` (fixed nature), `style` (ponctuel, lent, pinailleur,
fragile), `image` (6 image-minded: beauce, gulfcrest, hansa, rheinwerk, lebrun, coastal). Image-minded
shippers never ship from or to an embargoed port (`makeContract`).

On contracts and receipts a shipper shows its live reliability as 1–5 stars (`stars` = reliability / 20, `clientLine`
in `ui/payment.js`). The icon font draws ★ in gold whatever the colour, so the empty stars are greyed by a CSS filter
(`.stars-empty`); before v0.018 every shipper looked like five stars.

- Live reliability `state.clients[id].rel` drifts back to nature (1/240 per day); −10 on a client
  bankruptcy (out 60–120 days: no new contracts); −`DENOUNCE_HIT` when denounced
  (faillite 12, contestation 10, differe 4); floor 15.
- Loyalty per company 0–10: +1 per clean delivery, −1 late, −2 damaged; +2 if you stay discreet
  after an incident; −1/month after 60 days without work. `LOYAL = 4` (exempt from `clientRep`,
  can be poached, can order "payments" attack), `RESERVE_LOYALTY = 6`.
- **Reservation** (`reserveFor`): 25 % of a shipper's new contracts in a port go first, for 3 days
  and +4 % pay, to its most loyal partner (≥ 6) with a ship there or bound there.
- **Image pay** (`imageFactor`): image shippers pay −6 % at virtue 0 … +12 % at 100 (1 at 50), virtue read up to 100
  (« Mers propres » lets it reach 110, [15](15-victories-honours.md); before 2026-12-20 that deed meant +12 % whatever the
  virtue). The deed « Partenaires fidèles » doubles the
  share of contracts a loyal shipper reserves (`reserveK` in `reserveFor`).
- **Trusted carrier** (`TRUSTED.steps` in `sim/clients.js`, `trustedPay`; owner's picks 2026-12-10 and 2026-12-25): every
  shipper pays more as reputation rises, 1 % from 60, 2 % from 70, 3 % from 80, 5 % from 90 (only the last step until
  2026-12-25, which only an all-in respected company ever reached), on top of image pay; not
  emergency aid (`trustedK`). `trustedNext` gives the next step, said on the contract tag and in the top bar. `shipperK` = image × trusted is what every pay estimate reads (AI, captain at the helm,
  intel, the contract card's price), so the screen and the signature agree. Tag « 🤝 confiance +2 % » (its own %) on the contract
  card (`trustedTag` in `ui/panel-ship-tags.js`), a line on the Réputation card of the reputation page.
- **Office → Réputation**, the shippers' part (`shippers` in `ui/panel-office.js`): the shippers you have worked with (deliveries, incidents or
  a grudge), then « Chez les concurrents », each rival's shippers at loyalty 2 or more with their loyalty scale
  (partners, ≥ `LOYAL`, framed in green; owner's twist 2026-11-30: you see who has built a lot of trust), then the
  shippers never served folded under « Jamais servis (n) ».
- After a bad payment event the company chooses: **denounce** (virtue +2 `DENOUNCE_REP`, deed counter,
  shipper loses reliability, loyalty 0, grudge 120 days; within a calendar year each report counts
  `DENOUNCE_WEAR.k` half of the one before, and the first after 1 January counts in full again, for virtue and for the order of the seas: +2, +1, +0.5…, `denounceK`,
  the dates in `company.denounceT`; the deed and the shipper's loss always count in full; the window says what this one
  is worth and how many came before; owner's picks 2026-12-24 and 25, his notes in [13](13-reputation.md)) or **stay discreet** (loyalty +2,
  gratitude chance `GRATITUDE[style] + 0.03 × loyalty` → goodwill payment in 30–90 days).
  AI: vertueux denounces often; others only with no tie (`AI_DENOUNCE`). Computer leaders follow their brain instead (`leaderDenounces`, [16](16-ai.md)). Under a shadow company's « Loi du silence » a report, like any good deed, raises no order of the seas ([11](11-grey-black-trade.md)).

## Payment resolution (`payments.js`)

`createPayment` at delivery; humans press "Encaisser" (`collect`), AI collects at once.
`resolution` draws once: lateness line (under half a day: « Quelques heures de retard », without a number of days), early-delivery
bonus (2–5 %), damage reserves, fuel surcharge if fuel rose > 10 %, then **one** event from
`paymentRisk` (same odds shown on the contract):

```
bankrupt = max(0, (45 − R)/350) × (fragile 1.6)         → only 20–50 % paid, client goes down
dispute  = max(0.02, 0.03 + (100−R)/450 + (60−trust)/700) × (pinailleur 1.8) × (1 − 0.05 L)
defer    = (0.04 + (100−R)/600) × (lent 2) × (1 − 0.04 L)  → paid in DEFER_DAYS 15–45 days (receivable)
market move > 5 %: 25 % chance of renegotiation (−6 % max) or bonus (+5 % max)
```

**Fixed at signing** (2026-12-08, with the honours' advantages): the event from `paymentRisk` (partial payment of a
shipper going under, dispute, late payment) is decided when the contract is accepted (`contract.fate`, copied to the
payment), with the odds shown on the offer at that moment. The draw depends only on the contract (`fateRoll`: its id,
expiry and quantity), so `foulPlay(state, company, contract)` gives before signing exactly what signing will fix.
In a guided first game, contracts signed before the first delivery have no trick (`foulPlay`, owner's pick 2026-12-22, [18](18-first-game.md)).
Players see only the odds, as before, unless they hold the deed « Lanceur d'alerte »: the offer then carries the mark
(`foulLine` in `ui/payment.js`, « 📣 Vos informateurs : … »), and a contract without the mark pays without a trick.
Rivals and the captain at the helm holding the deed value marked contracts lower (`foulK`, `FOUL_LOSS`). A contract
signed before this version has no `fate` and is drawn at collection as before. Records « Réglé comme une horloge »
(+3 %) and « Le coup de l'année » (golden deals +30 %, owner's pick 2026-12-20) raise the pay at signing (`contractK`, tag
« 🏆 record » on the offer); so does the deed « Main tendue » for an aid contract (full price instead of nothing, tag « ❤️ prix plein »); see
[15](15-victories-honours.md).

Dispute: accept the 5–20 % withholding, or **contest** (fees 3 %, win odds `arbitrationOdds` =
`0.45 + trust/250 − R/500`, trust ±1, the **whole** payment waits 20–40 days, not only the disputed part (the window says so, 2026-12-31); the verdict is drawn at once, so « À recevoir » shows « Arbitrage en cours » and « ? » until the day). The receipt shows the odds as precisely as the
delivering ship's crew can tell (`payment.crew`: good/average/low, ≈ rounded to 10 %, exact).
A dispute is always in bad faith: nothing real triggers it (ship, crew, voyage and cargo play no part) and real damage
is already the separate "réserves" line, which cannot be contested. The receipt says so plainly (playtest 2026-11-30,
owner's pick): the line reads "conteste l'état de la marchandise, pourtant livrée intacte" (or "conteste en plus le
reste de la cargaison, pourtant intact" after reserves) with a red **abusif** tag (`openPayment` tags the dispute line,
always the last one, so receipts drawn before v0.018 get it too); the contract's "litige" tooltip and the denounce
window say the same. Charity payments never have events.

**Beaux parleurs** (crew skill `negociation`, owner's pick 2026-12-05; `TALK` and `talkSoft` / `talkMaster` in
`sim/crew.js`, the rank stored on the payment as `p.talk`): each rank cuts the lateness penalty, damage reserves,
dispute withholding and price renegotiation by `TALK.cut` 25 % (75 % at rank 3). The receipt ends with a line
« Beaux parleurs : X de retenues évitées » (the sum already inside the lines above, so no amount in its column; shown
from 500 $). Rank 3: a dispute is talked down on the spot (event `recul`: nothing withheld, the line keeps its
**abusif** tag, the lines are marked `abusive` so the tag no longer assumes the last line), and the shipper can still be
denounced (incident `contestation` with loss 0 and `talked`); a late payment (15–45 days, or a rival's 40–75) takes
`TALK.delay3` half as long (`talkDelay`). Rule 1: a rank-3 ship's contract cards say so before signing (`talkLine` in
`ui/payment.js`, and the shipper's tooltip `riskSummary`).
Pending payments and receivables count in net worth. When a payment is put off, the message says « Rien d'encaissé aujourd'hui : X
attendus dans N jours » (until v0.100 it said the sum was collected), and the month's letter shows « Facture encore à venir ».

## Prospecting (`prospect.js`)

Ship idle in port with empty holds, once per call: 24–48 h (Beaux parleurs at rank 3: at once, the result's
notification shown straight away, `startProspect` returns its `notes`). Odds
`0.1 + 0.06 size + (trust−50)×0.004 + 0.03 × best local loyalty + 0.04 × level + 0.05 × negociation rank`
(+ `TALK.prospect3` 0.10 at rank 3) (a held sea's +0.10 of 0.047 to 0.054 is gone with the seas),
clamp 0.08–0.85; blocked at a rival's family port. Success: 35 % (or always, if nothing loads
here) a **lead** at a port ≤ 1 800 nm, reserved until arrival + 3 days; otherwise a tailored contract
here reserved 2 days. Tailored = `makeContract` for the ship type (vintage → nearest modern proxy),
qty capped to 95 % dwt, pay × 0.95, `minRep 0`, the best-known shipper (never one holding a grudge). Never an offer
the Contracts tab would call out of reach (bug fixed 2026-12-02: a Caboteur at Dubai got steel for Houston, about
12 000 nm for a 7 800 nm range): the destination must be within one leg at service speed (`reach`, see above), the
lead port too (an electric ship's battery), and the finished contract must pass `checkContract` with the ship placed
at the loading port, or that try is dropped (10 tries). AI prospects with 25 % chance.
