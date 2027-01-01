# 04 · Economy and market

File: `web/js/sim/economy.js` (unless noted). Goods data: `web/js/data/goods.js`.

## Goods (`GOODS`)

26 goods (18 traded, plus 8 future goods carried on contracts only) with `price` ($/t), `holds`, `spread` (natural exporter/importer gap), `vol` (daily world
volatility), `depth` (t that moves a big port's price ~10 %), `lot` (typical cargo size), optional
`hazard`, `pollution` (1 = crude; ☣ polluting if ≥ 0.2), `perishable`.

| Group | Goods |
|---|---|
| Dry bulk (vrac) | cereales, minerai, charbon, engrais (☣ 0.25), acier and bois also fit divers |
| Liquid | brut (☣ 1), raffines (☣ 0.7) — `OIL_GOODS` |
| Gas / chem | chimie (☣ 1.3, chimique), gpl, gnl |
| General / boxes | manufactures, machines, cafe_cacao (conteneurs or divers) |
| Special | vehicules, camions (« Camions et engins »: trucks, buses, tractors, plant; car carrier only, 6 000 $/t, 16 exporters and 18 importers, all ports with a ro-ro terminal, owner's pick 2026-12-11), fruits (frigo, perishable), colis (lourd); machines and, from April 2030, pales also roll onto the car carrier (`ROLL_ON_GOODS`, owner's pick 2026-12-11: never its reference freight, so priced on cargo, container and heavy-lift ships) |
| Future (contracts only, from their month) | one every nine months (owner's pick 2026-12-11): sable_silice 2028-01, data_center 2028-10, verre_metal 2029-07, pales 2030-04, hydrogene 2031-01, methanol 2031-10, vaccins 2032-07, batteries 2033-04 (`future`, `FUTURE_GOODS`, `goodOpen` in `sim/tech.js`, routes in `FUTURE_ROUTES`, arrival news and `newgood` note: doc 07) |

Lists: `FOSSIL_GOODS` (brut, raffines, charbon, gpl, gnl), `USEFUL_GOODS` (cereales, cafe_cacao,
fruits, bois, vaccins → virtue), `OIL_GOODS` (virtue loss per loaded departure, refinery crisis), `isCleanGood` = not
fossil and pollution < 0.2. `MARKET_GOODS` = every good except the future ones (Markets shelves, records, trade; arrived future goods get their own shelf with routes, no price, doc 07);
future goods still get a world price and port entries so cargo values work.

## World prices and cycle (`dailyMarketUpdate`)

- `market.world[g]`: log-mean-reverting (half-life ~180 d), shock `vol × z`, clamp 0.45–2.6;
  brut/raffines share a common oil shock.
- **Unstable prices** (owner's ask 2026-12-31: « some events should increase the volatility of some products, instead of moving
  it up or down »): `shake(state, goods, until, why)` marks goods in `market.shaken[g] = { until, why }` (`why`: the crisis's
  id; `crisisTitle(why)` gives its name on screen). The crises that call it: five trade wars and the uncertain winter ([10](10-world-events.md)). Until then the world step is `SHAKEN.k` (3) times bigger (`volOf`), minus `(v² − vol²)/2`
  so the average price stays what it would have been: no lean up or down, waiting at the quay earns nothing. Each port's own
  swing (`ou`) is unchanged. `shakenOf(state, g)` reads it (null once `until` is past). Who reads it: the trade card and the
  buy window ([06](06-trade-tenders-finance.md)), regular lines and the captain ([08](08-voyages-routing-ice.md)), the rivals'
  risk margins ([16](16-ai.md)).
- **Days drawn ahead** (`market.ahead`, saved): a call to Max Mako ([06](06-trade-tenders-finance.md), `sim/maxcall.js`) draws the
  coming daily `z` of one good (and the shared oil shock for crude and refined) for the days of the trip. `dailyMarketUpdate`
  takes the first one of each list before drawing its own, so the world really follows what he read; a list is deleted once
  empty. Nothing else changes in the step: no lean, the same law.
- **Weekly record** (`recordHistory` in `sim/game.js`): `state.goodsHistory` keeps each good's world index, `{ t, world{good} }`,
  for a year (`PRICE_WEEKS` 53), for the curve of Markets (`ui/marketslate.js`). It draws nothing at random and no rule reads it. A game saved
  before it starts with an empty list: its curve begins the week it is loaded.
- `market.cycle`: global freight cycle, `cycle −= cycle/400; += CYCLE.sd × z`, clamp ±`CYCLE.max`
  (0.3; events can push to ±0.45).
- `market.freight[hold]` for the 10 `HOLD_TYPES`: mean-reverts (90 d) toward `FREIGHT_NORMAL × e^cycle`,
  noise 1.3 %/day, clamp `FREIGHT_MIN 0.6 … FREIGHT_MAX 2.6`.
- `market.shipIndex`: follows `(avgFreight/normal)^0.9` (75 d), clamp 0.5–1.8 → used and new ship prices.
- `market.fuelPremium` (0.8–1.4, 40 d), `market.repairLoad` (0.8–1.4, 60 d).
- Per port and good: `ou` (transient local deviation, 20 d, ±0.3), `imp` (mark of past trades,
  `TRADE_MARK.days` 60 d time constant: half gone in 42 days, a third left after two months; clamp −0.5…0.9), `stock` (exporters: `+production` per day up to `stockCap = 40 days`).

`production(p,g) = exp[g] × size/5 × depth/25` t/day.

## Local prices

```
role(p,g)   = imp[g] − exp[g]                       (+ importer, − exporter)
goodSpread  = liquids: spread × 0.74 ; others: 0.12 + 0.5 × (spread − 0.12)   (compressed)
basePrice   = price × world × (1 + role × goodSpread × SPREAD/2) × (1 + ou) × embargoFactor
midPrice    = basePrice × (1 + imp);  buy = mid × 1.01, sell = mid × 0.99   (BID_ASK)
embargoFactor (embargoed flag): importer ×1.08, exporter ×0.95
depth(p,g)  = depth × (0.2 + 0.16 size) × roleFactor × (embargoed ? 0.15 : 1)
quoteTrade: price moves by delta = ±qty × 0.1 / depth; average fill = base × (1 + imp + delta/2)
quoteTradeAt(…, days): same but ou, imp and world deviation decayed for the trip length (used for honest
              arrival estimates by AI and the UI "best outlet")
applyTrade: imp += delta × TRADE_MARK.mark (2); stock −= qty on buy
availableStock: exporters only, floor to 100 t
HANDLING_COST $/t (paid by the trader on buy and sell): vrac 3, liquide 1.5, divers 12, conteneurs 10,
              chimique 4, gpl 3, gnl 2.5, vehicules 35, frigo 18, lourd 60
```

**Prices remember** (`TRADE_MARK`, owner 2026-12-24: « prices should be influenced more by past trades, and longer »). A trade's
own price is unchanged (`quoteTrade`); the mark it leaves for the next ones is twice its own move (`mark`) and fades over
60 days instead of 12. Everyone's trades count, players and computers alike. The buy window says what past trades did to both
prices from 1 % up (`marksLine` in `ui/panel-ship-trade.js`, `tradeMark`), orange when it plays against you, green otherwise.
Lots and tenders keep their fixed prices.

## Fuel and repairs

- `worldFuelPrice = 620 × world.raffines × fuelPremium`; `fuelPrice(port) = world × PORTS.fuel × (1 + ou(raffines) × 0.4)`.
  An electric ship pays `elecPrice` instead (55 % of the reference price, following 30 % of its moves), × `ELECTRIC.generator`
  (3) in a port with no charging station ([07](07-ships-crew-equipment.md)).
- `fuelPriceAt(state, p, days)`: the expected price on arrival in `days` days (`worldFuelAt`: the raffinés deviation fades
  over 180 days, the premium over 40, the port's swing over 20). `fuelGap(state, here, ref)` = ref / price here − 1 and
  `FUEL_STEPS` [4 %, 10 %] drive the Mécaniciens experts' advice and their automatic full tank ([07](07-ships-crew-equipment.md)).
- `repairIndex = (0.65 + 0.35 × world.acier) × repairLoad`.
- `repairCost(state, ship, port, target, ids)`: the defects of the ship's logbook that this yard fixes, the ticked `ids`
  or, with a target %, the most urgent first (`idsToReach`), priced and timed one by one by `quoteJobs` in
  `sim/defects.js` ([07](07-ships-crew-equipment.md) « defects logbook »): points × `pointCost` (price × 1e6 × 0.0011) ×
  `DEFECT.depth` (1.15 minor, 1.45 serious) × the part's index (hull `0.65 + 0.35 × acier`, engines
  `0.65 + 0.35 × machines`, deck 1; × `repairLoad`) × `REPAIR_FACTOR` (1.25/1.0/0.85, now in `sim/defects.js`) × 0.8 on
  the yard's specialty part; days = points × 0.12 (× 0.8 at a big yard) + 2 days of dry dock for a serious hull defect,
  at most `FAST_REPAIR_HOURS` 12 h with Spécialistes de l'entretien at rank 3 (`fastRepair`, `sim/crew.js`). Returns
  `{ ids, jobs, points, cost, hours, to, dry, warranty }`. Free while a new ship's yard warranty runs (`underWarranty`, first
  `WARRANTY_DAYS` 365 days: `cost` 0, `warranty: true`). (The "yard short of orders" discount was dropped, owner's call: players
  would not bother.)

## Ship value and running costs

```
shipValue = max(scrap, sound − 0.8 × repairsTo90)
  sound   = price × 1e6 × max(0.06, (1 − age/life)^AGING.dep(0.75)) × shipIndex × yardK × techValueK
  scrap   = price × 1e6 × 0.04 × shipIndex
  yardK   = the yard factor of a new build (1 for every other ship)
  techValueK = the ship's generation and build options (`sim/tech.js`, 1 for gen 0), so a recent ship resells dearer
newShipPrice(type) = price × 1e6 × shipIndex      (× yard factor, − flag aid: actions.newBuildQuote)
aidOwed  = aid × max(0, 1 − age / NEWBUILD_AID.years(5))     (deducted from fleetValue, so from net worth and credit)
salePrice = max(0, shipValue × 0.95 − aidOwed)
burnPerDay  = burn × (speed/serviceSpeed)^3 × (1 + 0.006 age)          (× equipment 'burn')
crewDayCost = crew × 140 × FLAGS.crew × CREW_LEVELS.wage
opexDay     = opex × (1 + AGING.opex(0.015) × age)
laid up: opex × 0.3 + crew × 0.2
portFee     = (5000 + gt) × PORTS.fees   (shipPortFee(ship, port, state): × logisticians rank 3 × honours, doc 15:
              0 in a city helped with « Main tendue », 0 everywhere with the record « Toutes les escales »)
canalFee    = gt × CANAL_FEE {suez 12, panama 10, nsr 8}
wearPerHour = 0.0025 × (1 + age/15) condition points at sea
upkeepPerSeaDay = wear × 24 × price × 1e6 × 0.0011 × 1.17 × repairIndex   (estimate only)
```

Ship sale = `salePrice` (every "Vendre" button reads it); bank seizure = `shipValue × 0.75`.
A new build costs the same index as the value it is delivered at, and keeps its yard's factor in its value: with
`√shipIndex` and the flag aid not paid back, ordering and reselling on delivery made +17 % with no risk
(playtest 2026-11-28).

## Handling time

`handlingRate = HANDLING[hold] × size^0.8 × max(1, qty/20000)^0.6` t/day; `handlingHours ≥ 6`.
**Ship cranes** (`SHIP_TYPES.gear`: caboteur, vieux cargo, polyvalent, colis lourds, Handysize, Supramax,
frigorifique since 2026-12-23):
the ship handles itself, so `size` counts as at least `GEAR_SIZE` 3 (14 size-1/2 ports load 1.4–2.4× faster).
Contract pay is priced with port cranes (`voyageEstimate(..., gear: false)` in `makeContract`), so a geared
ship keeps the time it saves in small ports; the player's and the AI's own estimates count the cranes.
Loading/unloading is lengthened by strikes (`startBusy` waits for the strike end) and shortened by
logistics skill (−8 %/rank).

## Voyage estimate

`voyageEstimate({typeId, flag, from, to, qty, hold, speed, nm, canals, age})` → sea days, port days,
fuel t and cost (at origin price), fixed costs, fees (destination port + canals), upkeep, total.
Used by contract pricing (reference ship, 8 years old), AI trip costs, aid contracts, UI.

## Knobs

`BALLAST`, `BALLAST_HOLD`, `FREIGHT_NORMAL/MIN/MAX`, `SPREAD`, `CYCLE`, `AGING`, `AI_FLEET`, `GIANT` (giant cargo pool and
prime de grand volume, doc [05](05-contracts-clients-payments.md)),
`TRADE_MARK` (mark of past trades: size, days), `BID_ASK`, `FUEL_BASE`, `CANAL_FEE`, `HANDLING`, `HANDLING_COST`, `GEAR_SIZE`, `EMBARGO_PREMIUM`, `GOLDEN_CHANCE`,
`GOLDEN_EXPRESS`, `GOLDEN_LEAD` (how far a golden deal stays ahead, doc [05](05-contracts-clients-payments.md)). `BALLAST`, `SPREAD`, `AI_FLEET`, `CYCLE` and `AGING` are mirrored in `TUNING` (tests mutate `TUNING`,
so code reads `TUNING.spread`, `TUNING.ballast`, `TUNING.cycleSd`, `TUNING.dep`, etc.).
