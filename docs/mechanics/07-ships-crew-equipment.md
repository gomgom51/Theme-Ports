# 07 · Ships, fleet, crew, equipment

Files: `data/ships.js` (`SHIP_TYPES`, `CREW_LEVELS`, `CREW_DAY_COST`, `SHIP_NAMES`), `data/names.js` (names by language),
`game.refreshUsedMarket/makeListing/deliverOrder`, `actions.buyUsedShip/orderNewShip/sellShip/
layUp/reactivate/setCrew/repair/renameShip`, `sim/crew.js`, `sim/equipment.js`, `data/equipment.js`,
`data/sanctions.js` (`CONCEALMENT`). Ship sheet UI: `ui/panel-ship.js`, radar card `ui/radar.js`, pros and
cons `ui/shiproles.js`.

Names (`pickShipName(state, rng, flag)` in `core.js`): a name carried by no ship and no broker listing, from the pool
of the owner's flag language (`SHIP_NAME_POOLS`: French, English, Spanish, Portuguese, Dutch/German/Polish, Russian,
Greek, Italian, Turkish, Arabic, Persian, Chinese, Japanese, Korean, Malay/Indonesian), the listing port's flag for a
broker listing; then the French pool, then a numbered name. A bought listing or an absorbed fleet never brings a
second ship of the same name into a fleet (`fleetName`: « II », « III »…). Every pool is registered as untranslatable
names (`ALL_SHIP_NAMES` in `i18n.js`).

## The 22 models

| id | Name | dwt | holds | speed/max | burn | draft | crew | opex | price M$ | life | gt | vintage |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| caboteur | Caboteur | 6000 | divers,vrac | 11.5/12.5 | 8.5 | 6.5 | 9 | 2200 | 8 | 30 | 3000 |  |
| cargo_ancien | Vieux cargo | 9000 | divers,vrac | 12/13.5 | 15 | 8.2 | 18 | 1900 | 12 | 45 | 7000 | yes |
| polyvalent | Cargo polyvalent | 12500 | divers,vrac,conteneurs | 14/15.5 | 20 | 8.6 | 14 | 4000 | 26 | 28 | 9000 |  |
| colis_lourds | Navire colis lourds | 14000 | lourd,divers,conteneurs | 15/16.5 | 26 | 8.5 | 18 | 5200 | 38 | 25 | 12000 |  |
| vraquier_handy | Vraquier Handysize | 35000 | vrac | 13.5/14.5 | 24 | 10.2 | 19 | 4200 | 27 | 28 | 21000 |  |
| vraquier_supramax | Vraquier Supramax | 58000 | vrac | 14/15 | 30 | 12.8 | 21 | 5000 | 32 | 28 | 32000 |  |
| vraquier_panamax | Vraquier Panamax | 82000 | vrac | 14/14.8 | 34 | 14.4 | 22 | 5600 | 36 | 28 | 43000 |  |
| vraquier_capesize | Vraquier Capesize | 180000 | vrac | 14/14.8 | 52 | 18.2 | 24 | 7500 | 52 | 27 | 93000 |  |
| petrolier_ancien | Vieux pétrolier | 32000 | liquide | 14.5/15.5 | 30 | 11.2 | 26 | 3900 | 35 | 45 | 20000 | yes |
| petrolier_mr | Pétrolier de produits (MR) | 48000 | liquide | 14/15 | 30 | 12.2 | 22 | 5600 | 36 | 25 | 29000 |  |
| chimiquier | Chimiquier | 19000 | chimique,liquide | 14.5/15.5 | 24 | 9.8 | 22 | 6200 | 32 | 25 | 13000 |  |
| petrolier_aframax | Pétrolier Aframax | 110000 | liquide | 14.5/15.3 | 48 | 15 | 24 | 7800 | 62 | 25 | 62000 |  |
| petrolier_suezmax | Pétrolier Suezmax | 158000 | liquide | 14.8/15.6 | 58 | 17 | 25 | 8600 | 78 | 25 | 81000 |  |
| petrolier_vlcc | Superpétrolier (VLCC) | 300000 | liquide | 15/16 | 80 | 21.5 | 28 | 10500 | 120 | 25 | 160000 |  |
| petrolier_ulcc | Géant des mers (ULCC) | 440000 | liquide | 15.5/16.3 | 88 | 24 | 30 | 12000 | 115 | 25 | 234000 |  |
| gazier | Gazier (GPL) | 30000 | gpl | 16/17 | 36 | 11 | 24 | 7200 | 58 | 25 | 26000 |  |
| methanier | Méthanier (GNL) | 75000 | gnl | 19/20 | 110 | 11.8 | 30 | 13000 | 185 | 30 | 110000 |  |
| feeder | Porte-conteneurs feeder | 22000 | conteneurs | 18/20 | 46 | 10 | 17 | 4600 | 26 | 25 | 18000 |  |
| pc_panamax | Porte-conteneurs Panamax | 55000 | conteneurs | 21/23 | 110 | 13.5 | 22 | 9000 | 75 | 25 | 52000 |  |
| pc_geant | Porte-conteneurs géant | 200000 | conteneurs | 22/23.5 | 190 | 16 | 26 | 18000 | 180 | 25 | 220000 |  |
| porte_voitures | Transporteur de voitures | 21000 | vehicules | 19/20.5 | 65 | 10 | 22 | 8500 | 85 | 25 | 70000 |  |
| frigorifique | Navire frigorifique | 12000 | frigo | 20/22 | 45 | 9.5 | 20 | 7000 | 40 | 25 | 11000 |  |

Other fields: `idleBurn`, `tank`, `category`, `blurb`. `vintage` models are never built, only sold
used (26–42 years old) and are never contract reference ships. `gear` = ship cranes (faster handling in
small ports, see [04](04-economy-market.md)). `singleHull` (vieux pétrolier): at every call in one of the 18
strict-flag ports (`STRICT_FLAGS`) without `double_coque`, 49 % chance of a check: fine `max(250 k, 12 × gt)` (doubled in
the three cleanest strict ports, on the most sensitive coasts: Valdez, Le Havre, Yokohama) and trust −3, like a detention (`HULL_CHECK`, `hullRisk`, `hullCheck` in `incidents.js`). Shown on the broker card, the
contract card and the departure risks; the AI simply avoids strict ports with such a ship. `stock`: equipment delivered with every new or used ship
(`createShip`): the small general cargo ships get the transponder, switched off. `CONCEALMENT` (parcel hiding, lower
is better): small general cargo ships 0.45–0.6 … gas carriers 1.3–1.35 → general cargo ships are the
intended grey/black-trade tool. `darkCapable`: only ships with `divers` or `conteneurs` holds.

## Used market (broker, `state.used`)

- Refreshed weekly; size ≥ 16 + companies. Type weight `price^-0.3` (vintage 0.7): more small ships.
  Port: any non-seasonal port serving the type. Age 2…life−4 (vintage 26–42), condition 45–96
  (vintage 35–72). Price = `shipValue × U(LISTING_MARKUP 1.0, 1.1)`, never below the value (a listing under it
  could be resold at once for a profit, and buying it raised net worth); listing lasts 20–45 days.
- At game start each (start) home port gets a tired `caboteur` (22–26 y) and either a 1960s
  `cargo_ancien` (25 %), an old `petrolier_mr` (if the port has liquid terminals, 20 %), or a
  `polyvalent` — about 2.3 M$ and 4.5 M$. These starter listings are reserved for that company for
  `STARTER_DAYS` (30, `game.js`; `l.for`, `l.forUntil`, `listingOpen` / `reservedFor` in `actions.js`): rivals
  (AI included) neither see nor buy them (playtest: AIs bought every cheap starter ship within hours).
- Buying: pay listing price, ship appears in that port; winter-port perk adds ice class; rivals
  notified (≤ once a month for used ships).
- **Broker alerts** (`company.brokerAlerts`, `addBrokerAlert` / `removeBrokerAlert` / `matchesAlert`, at most
  `BROKER_ALERTS_MAX` 6): a model plus an optional maximum price. When the weekly refresh adds matching listings, a
  `broker` note (one per company) toasts "Alerte courtier : …" with **Voir**, which opens the Occasion tab on the listing
  (`focus: listing-<id>`). Form and alert chips sit at the top of the Occasion tab; matching cards come first with a
  "🔔 votre alerte" tag.

## Ship auction (`sim/auction.js`, `ui/auction.js`, owner's design)

Super rare (`AUCTION.chance` 0.3 %/day, about one a year, one at a time, within the open-opportunity cap `OPPS`). A
ship with no owner in the game (seized by a port for unpaid dues, sold by court order after a foreign bankruptcy,
abandoned, seized by a foreign bank: never another company's ship, owner's call) goes under the hammer at a quay:
non-vintage type weighted `price^-0.3`, non-seasonal and non-embargoed port serving the type, age 5…life−6,
condition 45–80 %. Value = `shipValue`; starting price 55 %, step 2.5 % (rounded to 10 k$); 2–4 outside bidders
(`BIDDERS`), each with a hidden ceiling of 75–102 % of the value drawn at the announcement (saved). News and an
`auction` note; the card (🏛) opens the auction room when clicked (`auctionDialog`): the ship, its value and what it
would fetch resold at once (95 %, as `sellShip`), pros and cons, then bid by bid (`auctionBid`): bidders whose ceiling
cannot follow drop out, the richest left outbids by one step; nobody left = sold, paid in cash, the ship is delivered at
the quay in the stated condition (`createShip`, winter kit). The player can leave the room and come back before the
date, or withdraw for good (`auctionQuit`, their last bid falls). Unsold to a player at the date: the best outside
bidder wins (news). The AI does not take part. Ship name: `pickShipName`, registered as a name for translation.

## Broker cards (`ui/panels.js`, `ui/shiproles.js`)

Each card (used and new) and each ship sheet (top of the Appareiller tab, `shipDetails`) lists the model's pros (+) and cons (−) as scales, no figures
(`SHIP_ROLES`); every graded scale in the game (discretion, shipper loyalty, crew skill ranks) uses the same
rising-bars icon (`ui/grade.js`), plus lines built from the data so they stay true: ship cranes, single hull (until a reinforced
hull is fitted), transponder included, hull discretion level ≥ 3, and "over twenty years" on old used listings.
The mini radar is a button opening the big sheet (labelled radar, pros/cons, specs), where a dashed outline can
compare with the same model new (used listings) or with one of the player's own ships (`compareSets`).

Buy buttons have three states (`purchase` in `ui/panels.js`, `buyingPower` / `borrowFor` in `actions.js`): enough cash →
**Acheter / Commander**; cash plus the bank's free credit line covers it → **Emprunter X et acheter / commander** (teal,
with "💳 Prêt de X · ≈ Y d'intérêts par jour"; `buyUsedShip` / `orderNewShip` take `{ loan: true }` and borrow exactly
the missing amount, in 10 000 steps, after their own checks); out of reach → greyed, with "🔒 Il manque X même avec le
crédit · ≈ N mois de bénéfices" (last month's result). Every price shows its immediate resale under it ("revente",
`eco.resaleAt`: `salePrice` of the same ship, new builds with their yard factor and aid owed), so a flip visibly loses.

## New builds (`YARDS`, `orderNewShip`)

`newBuildQuote` = `newShipPrice × yard factor` (gross), minus the flag `subsidy` (aid; e.g. CN 12 %, KR 10 %, JP 8 %).
Paid up front, delivered after the yard delay with 60 % fuel; counts in net worth as `ordersValue` meanwhile. The
delivered ship keeps its yard factor in its value (`ship.yardK`) and carries its aid (`ship.aid`): sold within
`NEWBUILD_AID.years` (5), it pays back the unexpired share (`aidOwed`), which is also deducted from the fleet value
meanwhile. Shown in the Neuf tab's hint, the order window and the Vendre tab.
The Neuf tab opens on the company's own country's yard (`homeYard`: Rotterdam for NL, Shanghai for CN…), else the
cheapest yard. The order window takes an optional ship name (24 characters; otherwise one is picked at delivery).

## Selling, lay-up, reactivation

- Sell in port or laid up: `salePrice` = `shipValue × 0.95` minus any new-build aid still owed. A **detained** ship can be sold on the spot (unused
  share of the forced repair refunded) — rule 2.
- Lay up (empty holds): status `laidup`, crew × 0.2, opex × 0.3, no insurance change.
- Reactivate: `20 000 + 3 × opex`, 48 h `réarmement`.

## Condition and repair

Condition 0–100 falls at sea (`wearPerHour`, storms ≥ force 9, incidents, sabotage). Effects:
incidents (`wearRisk`), sinking, speed below 50 %, inspections (threshold 55, or 62 if > 20 y),
insurance void below `SEAWORTHY` 40 at departure, value. Repair at a yard (`repairCost`, see [04](04-economy-market.md)).
Thresholds have one definition each in `sim/incidents.js`: `inspectionThreshold`, `SLOW_BELOW` 50, `STORM_SINK_BELOW` 22
(and `SEAWORTHY` from `insurance.js`).

**Gauges** (`ui/gauge.js`, owner's pick "option A"): the hull bar is marked with a notch at each threshold (red once
crossed), its hatched end is the wear expected by arrival, and its caption names the next threshold (🏛 inspections,
⏳ speed, 🛡 insurance, 🌊 storms) or the most serious one already crossed ("sous 🛡 40 %"). Fuel is a graduated
vertical tank: the blue line and arrow are what the current leg needs (at sea: `fuelToFinish`; in port with a planned
departure: `planVoyage`), a red hatch shows the shortfall, and the caption reads "arrivée +N t", "manque N t" or "N j de
mer". Hovering gives the details (thresholds, condition on arrival, repair price here, the speed that is enough when
short). Used in the ship sheet header (beside the picture), every fleet row, and the Port call pump, where the tank
replaces the old dial, fills with an animation, and a chip "Assez pour <port>" buys the leg's need + 12 % (the
automatic refuel's margin, `fuelForLeg`).

## Crew levels (`CREW_LEVELS`)

| Level | wage | safety (incidents, sinking) | info (estimates shown) | fight (piracy defence) |
|---|---|---|---|---|
| 0 de base | ×1 | ×1 | a word | 0 |
| 1 confirmé | ×1.35 | ×0.85 | rounded figures | 0.8 |
| 2 chevronné | ×1.8 | ×0.7 | exact figures per voyage | 1.0 |
| 3 vieux briscards | ×1 | ×0.6 | exact figures | 1.3 |

Upgrading costs a hiring bonus = 30 days of the wage difference (never negative). Level 3 is never hired: it
comes free (no bonus, base wage) when the Vieux briscards skill reaches rank 3 (`unlock: 'briscard'`, gated in
`setCrew`), and is shown locked in Port call → Crew until then. If the rank drops (poaching, `loseBriscardPoint`),
`checkBriscards` puts the crew back to its former level (`ship.crewWas`). Crew level also sets discretion
(`crewDiscretion` 1 / 0.9 / 0.8 / 0.75 on customs and patrols), XP speed (`learnRate = 1 + 0.25 level`), crew
ransom size, and how precisely the screens give estimates (`info`): risks (`ui/risk.js`), customs odds
(`riskWords`), dispute odds (`oddsWords`, receipt), what each destination pays (Set sail list: contract count /
best pay rounded / exact best profit per day with the empty run there, `destPayInfo` in `ui/intel.js`). Wherever
only a word is given, a muted line says a more experienced crew would put a figure on it (`crewHint`). Facts
about your own company (books, values, records, loan room) are always exact.

## Crew experience and skills (`sim/crew.js`)

XP = days at sea × learnRate; points at `XP_STEPS` 60, 150, 270, 420, 600, 810 days (6 points, enough to max
two skills; max rank 3 per skill). `crewMaxed` = all 6 earned (an automation gate).
Automation gates (owner's call, [08](08-voyages-routing-ice.md) standing orders): the regular line needs a crew
confirmé or better with `crewMaxed`; the captain's choice needs crew level 3 (vieux briscards). A basic crew means
every order by hand. Player assigns; AI
auto-assigns by ship family (`aiPriority`) and never takes Vieux briscards.

| Skill | Effect per rank |
|---|---|
| combat | +0.6 piracy defence (boarding and fight) |
| entretien | wear −6 % |
| mecanique | speed +1.5 % at the same setting |
| contrebande | customs detection −12 % |
| logistique | loading/unloading −8 % |
| negociation | penalties, reserves, withholding, renegotiation −12 % at collection; +0.05 prospecting |
| briscard (Vieux briscards) | rank 1: the ship sheet (Contracts tab) names the best deal within reach (contract or golden deal anywhere, tender via its best source, trade from here) by profit per day; rank 2: for each city tender the ship can serve, the 3 closest ports to buy from (price, days, margin); rank 3: arrival prices and room left after rivals' commitments, rivals on their way named, and the crew becomes level 3. Estimates from `sim/intel.js` ([06](06-trade-tenders-finance.md)) |

Crew XP is lost if the crew is abandoned to kidnappers or poached by the `crew` attack (−1 point).
`loseBriscardPoint(ship)`: −1 Vieux briscards rank and XP back one step (to earn again at sea); used when the player
takes control back from the captain's choice (automation).
Fully trained crews feed the "École de la mer" deed and "Les loups de mer" record.

## Equipment (`data/equipment.js`, installed at a yard)

| id | Effect | Price | Upkeep/day |
|---|---|---|---|
| barbeles | +1.6 boarding defence | 30 k + 0.6 gt | — |
| gardes | +4 on-board fight defence | 50 k | 2 600 |
| citadelle | hijack becomes looting | 120 k + 1.2 gt | — |
| navigation | collision ×0.6, grounding ×0.55, +0.7 approach defence | 90 k + 1.4 gt | — |
| incendie | fire ×0.6, fire sinking ×0.5 | 60 k + gt | — |
| double_coque | spill ×0.4 (tankers, chem, gas only) | 20 × gt | — |
| cachettes | parcel detection ×0.55 | 70 k | — |
| economiseur | fuel ×0.92 | 3.5 % of new price | — |
| brouilleur | sanctions/patrol odds ×0.5, collision ×1.3, patrol evasion +0.2; switchable | 25 k (free on caboteur, vieux cargo, polyvalent) | — |
| glace (ice class) | +21 days each end of ice season, escort at 40 %, fuel ×1.03 | 150 k + 9 gt | — |

`equipMod(ship, key)` multiplies the `mods` of all installed items that are switched on. A `switchable` item
(transponder) is switched on or off anywhere, even at sea (`toggleEquipment`, `ship.equipOff`): off, it has no
effect at all. When a tainted ship heads for an enforcing port, or a parcel is on board, with the transponder off,
the departure risks remind the player. Removal is free (not at sea).

Refit queue (`installEquipment`, `ship.refit`): while a ship is busy with an installation, more items can be added
("Ajouter à la file"): paid at once, fitted one after the other (each starts when the previous ends), and the ship
stops for orders only once, when the last is done (`portHour` clears `ship.refit`). An item still waiting in the queue
can be cancelled and refunded, the later ones move up; removing the item being fitted refunds nothing but cuts its
remaining time. `installBlock` gives the reason when Install is unavailable (at sea, no yard, ship busy with something
else, not enough cash), shown on the button and, for cash, under the card. The AI never queues (it installs only on an idle ship).
AI installs barbeles (cash > 3 M$), citadelle (> 8 M$), cachettes (shadow AI).
