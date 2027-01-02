# 07 · Ships, fleet, crew, equipment

Files: `data/ships.js` (`SHIP_TYPES`, `SHIP_CATEGORIES`, `CREW_LEVELS`, `CREW_DAY_COST`, `SHIP_NAMES`, `SURVEY`), `data/names.js` (names by language),
`game.refreshUsedMarket/makeListing/deliverOrder`, `actions.buyUsedShip/orderNewShip/sellShip/
layUp/reactivate/setCrew/repair/survey/renameShip`, yard surveys `sim/survey.js`, `sim/crew.js`, crew advice `sim/advice.js`, `sim/equipment.js`, `data/equipment.js`, Chantier tab helpers `ui/gear.js`, equipment pictures `web/img/equipement/` (`tools/icons/equipment.mjs`),
`data/sanctions.js` (`CONCEALMENT`), technology race `data/tech.js`, `sim/tech.js`, `ui/tech.js`. Ship sheet UI:
`ui/panel-ship.js`, radar card `ui/radar.js`, pros and cons `ui/shiproles.js`, what a ship type can carry `ui/cargolist.js`, the broker alert's menu `ui/alertmenu.js`.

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
| petrolier_ancien | Vieux pétrolier | 32000 | liquide | 14.5/15.5 | 30 | 11.2 | 26 | 3900 | 20 | 45 | 20000 | yes |
| petrolier_mr | Pétrolier de produits (MR) | 48000 | liquide | 14/15 | 30 | 12.2 | 22 | 5600 | 36 | 25 | 29000 |  |
| chimiquier | Chimiquier | 19000 | chimique,liquide | 14.5/15.5 | 24 | 9.8 | 22 | 6200 | 32 | 25 | 13000 |  |
| petrolier_aframax | Pétrolier Aframax | 110000 | liquide | 14.5/15.3 | 48 | 15 | 24 | 7800 | 62 | 25 | 62000 |  |
| petrolier_suezmax | Pétrolier Suezmax | 158000 | liquide | 14.8/15.6 | 58 | 17 | 25 | 8600 | 78 | 25 | 81000 |  |
| petrolier_vlcc | Superpétrolier (VLCC) | 300000 | liquide | 15/16 | 80 | 21.5 | 28 | 10500 | 120 | 25 | 160000 |  |
| petrolier_ulcc | Géant des mers (ULCC) | 440000 | liquide | 15.5/16.3 | 88 | 24 | 30 | 12000 | 115 | 25 | 234000 |  |
| gazier | Gazier (GPL) | 30000 | gpl | 16/17 | 36 | 11 | 24 | 7200 | 45 | 25 | 26000 |  |
| methanier | Méthanier (GNL) | 75000 | gnl | 19/20 | 110 | 11.8 | 30 | 13000 | 185 | 30 | 110000 |  |
| feeder | Porte-conteneurs feeder | 22000 | conteneurs | 18/20 | 46 | 10 | 17 | 4600 | 26 | 25 | 18000 |  |
| pc_panamax | Porte-conteneurs Panamax | 55000 | conteneurs | 21/23 | 110 | 13.5 | 22 | 9000 | 75 | 25 | 52000 |  |
| pc_geant | Porte-conteneurs géant | 200000 | conteneurs | 22/23.5 | 190 | 16 | 26 | 18000 | 180 | 25 | 220000 |  |
| porte_voitures | Transporteur de voitures | 21000 | vehicules | 19/20.5 | 65 | 10 | 22 | 8500 | 85 | 25 | 70000 |  |
| frigorifique | Navire frigorifique | 12000 | frigo | 20/22 | 45 | 9.5 | 20 | 7000 | 40 | 25 | 11000 |  |

Giants (owner's pick 2026-12-11): the four models of 165 000 dwt or more (Capesize, VLCC, ULCC, giant container ship)
get their own pool of giant-size cargo in the world and the prime de grand volume (+30 % over 150 000 t), doc
[05](05-contracts-clients-payments.md); their broker cards say so (`GIANT_PAY` in `ui/shiproles.js`). The car carrier
is the only ship for trucks and plant (« Camions et engins », `camions` in `data/goods.js`, owner's pick 2026-12-11), and
also loads machines on its ramps and, from April 2030, wind turbine blades on its decks (`ROLL_ON_GOODS`: that freight is
priced on cargo and heavy-lift ships, so machines pay less than cars, said in its cons): 21 loading ports instead of 12.

Prices (owner's pick 2026-12-29, « Lower both, explain the ULCC »): the old tanker went from 35 to 20 M$ and the LPG carrier
from 58 to 45. The dearer a model, the more it earns, nearly in price order; these two were out of line (figures in
[history.md](../balance/history.md)). The catalogue price also sets the used price, `pointCost` (repairs), surveys, part of the
equipment and the insurance, so all of these fall with it, for ships already in a fleet too. Computer players train a crew from
55 M$ of catalogue price (`ai.js`, `brains/base.js`), so most no longer do it on an LPG carrier. The ULCC (115) stays under the
VLCC (120) on purpose: it enters 8 ports against 13 and earns less, and its first drawback says so in words (`SHIP_ROLES`).
Change one of the two prices, reread that line.

Other fields: `idleBurn`, `tank`, `category`, `blurb`. `vintage` models are never built, only sold
used (26–42 years old) and are never contract reference ships. `gear` = ship cranes (faster handling in
small ports, see [04](04-economy-market.md)): every model drawn with cranes or derricks has it, the refrigerated ship since
2026-12-23 (it was drawn with three cranes and did not use them, owner: « please correct the mistmatch »). `singleHull` (vieux pétrolier): at every call in one of the 18
strict-flag ports (`STRICT_FLAGS`) without `double_coque`, 49 % chance of a check: fine `max(250 k, 12 × gt)` (doubled in
the three cleanest strict ports, on fragile coasts: Valdez, Le Havre, Yokohama) and trust −3, like a detention (`HULL_CHECK`, `hullRisk`, `hullCheck` in `incidents.js`). Shown on the broker card (and Augustin's red warning on its
Occasion card), the contract card and the departure risks; the AI simply avoids strict ports with such a ship. `stock`: equipment delivered with every new or used ship
(`createShip`): the small general cargo ships get the transponder (always on since 2026-12-13). `CONCEALMENT` (parcel hiding, lower
is better): small general cargo ships 0.45–0.6 … gas carriers 1.3–1.35 → general cargo ships are the
intended grey/black-trade tool. `darkCapable`: only ships with `divers` or `conteneurs` holds.

**Looks** (owner's picks 2026-12-23 and 24): every model has several drawings, with no effect on the game
(same price, same figures, same broker card): four for the three models met most often, three for the 19 others. `SHIP_LOOKS` in `data/ships.js` says in which building years a look exists, `LOOKS`
in `ui/shipshapes.js` holds what each one changes in `SHIP_ART` (house, hatches, cranes, sheer, stern).

| Model | 0 (the first drawing) | 1 | 2 | 3 |
|---|---|---|---|---|
| Caboteur | today's | modern (from 2010) | older, two derricks (until 2012) | bridge forward (from 2000) |
| Cargo polyvalent | today's | modern tower aft (from 2008) | older, a hold behind the bridge, derricks and a crane (until 2012) | bridge forward (from 2004) |
| Vieux cargo | bridge amidships | bridge three quarters aft | all aft | tall masts |
| The 18 other models built new | today's (from 2010) | **older** (until 2013): rounded stern, stepped house, curved deck line, lifeboats on davits | **newer** (from 2019): straight stem, slim tower with an enclosed bridge, separate funnel (bridge at the bow on the giant container ship and the heavy-lift ship) |
| Vieux pétrolier | today's | older (until 1994): bridge forward of the middle, four masts | newer (from 1992): everything aft |

By age (owner's pick 2026-12-24, « By age »: an old used ship looks old at first sight): the years are those of `BY_AGE` and overlap a
little, so a ship built in 2012 can be either. A yard never builds an older look again: a new ship gets today's or the newer one,
depending on the yard. The years are building years, not ages: in 2036 a ship of 18 years wears today's look, next to the X-bows of
2028 and after. In the used listings of 27 recorded games: about one in five older, one in four newer in 2028 and 2029.

The look is a number, `look`, chosen without the game's random draws (`pickLook`, a hash), so a seed gives the same game as before.
A used listing or an auction ship draws it from its building year and its number; a new ship takes its yard's (`yardLook`: each yard
builds its own, the Neuf tab and the order window show it before you pay). It follows the ship for life (`ship.look`, and the gone
ships in `pastShips`) into every drawing, through `artKey`. In an older save the ships and listings already there keep drawing 0.

**Yard colours** (owner's pick 2026-12-24, « Yard colours »): each yard paints a new ship with its own hull drawing, in one of three colour
sets, picked in the order window under the ship's picture (`paintPicker` in `ui/panel-orders.js`: « De série » + three cards). Free, no effect on
price, speed or delay. `YARD_PAINTS` in `data/paints.js` holds the sets, `ui/paints.js` (`paintAt`) the drawings:

| Yard | Drawing | Sets |
|---|---|---|
| Shanghai | cloud bands | Laque noire, Jade, Brume du fleuve |
| Busan | whale (pale belly; the killer whale's patch) | Baleine bleue, Orque noire, Baleine grise |
| Yokohama | crane feathers | Indigo, Grue blanche, Prune |
| Singapour | chevrons | Bleu des détroits, Lion, Maison-boutique |
| Dubaï | lozenges | Teck, Perle, Nuit du désert |
| Rotterdam | river barge (white bulwark, coloured bow) | Vert des canaux, Delft, Vieille brique |
| Ras Laffan (national) | three gas spheres on their legs | Grenat, Dune, Mangrove |
| Haïfa (national) | Mount Carmel, a long ridge with cypresses coming down to the sea | Olivier, Pierre blanche, Figue |
| Gdańsk (national) | three houses with stepped gables | Ambre, Baltique, Vert-de-gris |

« De série » (the model's own livery) is the default, and the only livery of the rivals, the used ships and every ship ordered before. The
paint is an id like `busan2`, checked by `paintOf` in `orderNewShip` (another yard's paint counts as none), kept on the order
(`order.paint`), then on the ship for life (`ship.paint`, `pastShips`, the chronicle) and drawn in every view through `artKey` (…`#busan2`):
side, bow, sea, quay, dry dock, yard hall, films and the map. It replaces the hull, deck gear and hatch colours, never the
funnel, the company's emblem or the neon light, so the company is still read at the same places. On the map only the colours show, not
the drawing (`map` tones, all 16 or more CIEDE2000 from the seven company colours).
A drawing stops before the ship's name and the pictogram of the gas and car carriers (`ptLim` in `ui/pixelship.js`, passed to `paintAt` as
`lim`). On a low hull (under 12 rows of dots) the three national drawings use small hand-drawn versions (`HOUSES`, `SPHERES`, `RIDGE`), and
the bow view always takes those, stretched along the hull (`ui/shipbow.js`), so that they stay readable at the far end of the ship.

**One model outside the lists**: the cargo sailing ship (`SHIP_TYPES.voilier`, not enumerable), lent for the Trident's race and kept by its winner
([19](19-trident.md)). No broker, yard, alert or rival ever offers one, but `SHIP_TYPES[ship.type]` finds her everywhere, so a loop over models must
keep using `Object.keys(SHIP_TYPES)`. `sail: true` (`tech.isSail`): no tank, no fuel, no speed slider, the wind decides ([08](08-voyages-routing-ice.md));
the other figures are a coaster's (5,000 t). Her drawing (owner's direction 2026-12-26: « a very modern ship to mimick the old sailboats »): bow
`clipper`, gear `dyna` (a mast with its square sails) and `fin` (spanker and jibs), `reach` (how far the bowsprit goes past the bow), drawn in
`ui/pixelship.js`, `ui/shipmesh.js` (map) and `ui/shipbow.js` (seen from the bow, sails furled in port). Not balance-tested.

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
- **Broker alerts** (`sim/brokeralerts.js`; `company.brokerAlerts`, `addBrokerAlert` / `removeBrokerAlert` / `matchesAlert`, at most
  `BROKER_ALERTS_MAX` 6): a model (`{type}`) or a whole category (`{cat}`, a key of `SHIP_CATEGORIES`, « Tous les
  pétroliers », owner's ask 2026-12-21) plus an optional maximum price. When the weekly refresh adds matching listings, a
  `broker` note (one per company) plays the `brokerfound` scene (the listed ship at the quay, doc
  [01](01-architecture.md)) with **Voir l'annonce**, which opens the Occasion tab on the listing (`focus: listing-<id>`);
  with that scene turned off (its checkbox or ☰ → Scènes) it toasts "Alerte courtier : …" with **Voir**. A « 🔔 Alerte » chip at the top of the Occasion tab opens the form (new-player review
  2026-11-30); alerts already set stay in view as chips; matching cards come first with a "🔔 votre alerte" tag.
  **The alert's menu** (`alertPicker` in `ui/alertmenu.js`, owner's pick 2026-12-21, mock-up B, replaced a plain list of
  the 22 models by new-ship price): a button shows the choice (the model's picture and name, or « Tous les … »); it opens,
  under the form and as wide as it, the six categories on the left (the words of the Neuf tags, `SHIP_TYPES[…].category`,
  with their number of models) and on the right that category's models from smallest to biggest by `dwt` (the tonnes,
  first figure of every broker card), each with its picture in the grey of the listings (`LISTING_COLOR`), its tonnes,
  « · N dans votre flotte » when the company already owns some (`shipsOf`, owner's ask 2026-12-21) and how many are for
  sale now (or « aucun »). The first row, « Tous les … » with the category's tonnage range, sets the alert
  on the whole category. Open state, shown category and choice live in `app.form` (`alertMenu`, `alertCat`, `alertPick`);
  a click elsewhere or Échap closes it without closing the panel.
- **Abordables / Tous** (`app.form.brokerAll`): the Occasion tab shows by default only what cash plus credit can buy
  (`purchase(…).ok`) and the listings of your alerts; « Tous » shows the whole list. The ship price index left the panel
  subtitle for the tooltip of the cash and credit line.
- **The broker, Augustin Carène « le Sommelier »** (owner's pick 2026-12-13, cosmetic only: no price or rule depends on
  him; `ui/broker.js`, portrait in `tools/portraits/`, repainted 2026-12-24 with the others). At the top of the Occasion tab: his bust in
  a brass frame (not the advisors' wood: he keeps a shop, he does not advise; `fitFace` in `portraits.js`: 240 screen pixels at
  1080p, 320 at 1440p, in the style picked for the portraits; owner's pick
  2026-12-13, « il est si petit ! », twice the first size; he says his line aloud, mouth, eyelids and brows moving like the advisors', when you reach him or when the
  line changes, then rests; still with animations off), his name, one line in a speech bubble, then beside the bust,
  under the bubble, two hint lines (cash and credit, large-fleet costs) and the filters (Abordables,
  Tous, 🔔 Alerte); the alert form opens under the desk. On each Occasion card (owner's picks 2026-12-13): the ship sits in a
  bottle lying on two wooden blocks on the card's paper (pale sky inside, putty sea, cork; `ui/bottlepx.js`, room `BOTTLE`
  of `pixelship.js`; the inspect window, Neuf, the ship sheet and the quay scenes keep their own pictures), and
  under the name his one-line tasting note (`brokerTaste`). A single-hull old tanker always gets his warning instead, in red
  with ⚠ (owner's line 2026-12-16, cut to two lines at his pick; rule 4: the low price draws new players in): « Un vieux
  fût au bouquet attractif, qui tourne vite au vinaigre dans certains ports : à décanter. », the single-hull line of the ship's cons on hover (`SINGLE_HULL` in `ui/shiproles.js`, the same test as
  the roll, `singleHull` in `incidents.js`). Otherwise the first that applies of: big refit due, inspection within a
  year, expert's risk high or worse (`listingRisk` in `ui/risk.js`), condition under 60 %, newer generation, 20+ years at
  80 %+, under 8 years at 80 %+, 25+ years, else one per ship family (first hold). Never praise that the card's
  condition, age, risk or inspection contradicts (rules 1 and 4); two takes alternate down the list where cards repeat. He is the dark-suited man with the brass bell of the `brokerfound` and `buyship`
  quay scenes (same suit, collar, hat, bell and briefcase colours), a dapper English gentleman with square dark glasses
  and a walrus moustache who talks about hulls like vintage wine and never about money. His line on Occasion, first that
  applies: a listing of your alerts is for sale; nothing within cash plus credit; the starter listings held for you (their
  port); else one of six greetings (`GREET`), the same all week; a visit in another week gives the next one, so none comes back
  before the others are said (kept in `company.greet`; owner 2027-01-01, after a tester met the same one on three visits). A name easter egg may take the place of the
  greeting and of the held-listings line in some weeks (`brokerQuip` in `data/eggs.js`, see 01-architecture). His lines never
  say anything the cards do not show (rule 1). The `brokerfound` scene's title uses his first name (« Augustin a trouvé
  votre navire »).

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

## Broker cards (`ui/panel-broker.js`, `ui/shiproles.js`)

**What a ship type can carry** (`typePick` in `ui/cargolist.js`, owner's pick 2026-12-19, « A : liste courte »): every
ship type name is a button with a ▾. That covers the broker's tag on Occasion cards, the category tag on Neuf cards, the type
in the fleet list and the yard orders, the ship panel's subtitle, the caption of the Navire sheet and the auction window. A
click opens a small menu listing, one per line with its icon, each good whose `holds` meet the type's `holds`
(`GOODS` / `SHIP_TYPES`). Future goods follow under « Plus tard, sous contrat ». Each one shows its arrival date if this ship's
generation can take it, and « navire AAAA+ » if it can't. A future good that has already arrived and that this ship can
take moves up to the main list, marked « sous contrat ». A click elsewhere, Échap or scrolling the list closes the menu.
It follows the panel's refreshes (`data-cargo-key`).

**Cards are clear tiles** (owner's pick « Build all five », 2026-12-22, `ui/tile.js`). Used (`listingReasons`): the model's best
pro and its con, then every cost or danger, never dropped (rule 1): yard survey or refit due within a year with its estimate
(`listingVisit`: the listing's own defects count in, so a refit's price is the one asked after buying),
incident risk from « élevé » up or « trop usé pour être assuré », single hull; under the price, the
price once repaired, the only place for the repairs (what they are on hover, `wearText`; owner's pick 2026-12-29); age, condition, tonnage and port in one grey line, specs on its hover, resale on the price's hover. New: two pros, one
con, tonnage, speed, delivery. Too dear: the card fades and one 🔒 line says « Il vous manque X » (`shortLock`), with
a gauge from 60 % of the price and, when last month made a profit, how many such months are missing.

Each ship sheet (inspection window, Appareiller tab, `shipDetails`) lists the model's pros (+) and cons (−) as scales, no figures
(`SHIP_ROLES`); every graded scale in the game (discretion, shipper loyalty, crew skill ranks) uses the same
rising-bars icon (`ui/grade.js`), plus lines built from the data so they stay true: ship cranes, single hull (until a reinforced
hull is fitted), transponder included, hull discretion level ≥ 3, and "over twenty years" on old used listings.
The picture is a button opening the big sheet (pros/cons in view, surveyor's dates and logbook of a used ship; labelled radar, comparison chips and specs folded
under « Caractéristiques »), where a dashed outline can
compare with the same model new (used listings) or with one of the player's own ships (`compareSets`).

Buy buttons have three states (`purchase` in `ui/shipbuy.js`, `buyingPower` / `borrowFor` in `actions.js`): enough cash →
**Acheter / Commander**; cash plus the bank's free credit line covers it → **Emprunter X et acheter / commander** (the same
navy key with the brass bell as a purchase in cash, with "💳 Prêt de X · ≈ Y d'intérêts par jour"; `buyUsedShip` / `orderNewShip` take `{ loan: true }` and borrow exactly
the missing amount, in 10 000 steps, after their own checks); out of reach → greyed, with "🔒 Il manque X même avec le
crédit · ≈ N mois de bénéfices" (last month's result). Every price shows its immediate resale under it ("revente",
`eco.resaleAt`: `salePrice` of the same ship, new builds with their yard factor and aid owed), so a flip visibly loses.
Past twelve ships a company pays large-fleet costs ([12](12-finance-bank.md)): the Used and New tabs open on
« Vous pouvez dépenser X » (cash and credit) and two tags that say where the fleet stands (`fleetTags` in `ui/fleetcost.js`, sentences on hover;
`fleetHint` keeps the sentence in Office → Money), and once the next ship would be the 13th or more
the inspection window (`purchase().note`) and the auction room carry « 🏢 Navire n° N : + X de frais de grande flotte par mois »
(`fleetFee`, under the loan line when there is one). The cards of the list do not repeat it.
The buttons of a window where a ship is bought never scroll (owner's ask 2026-12-27): inspection of a used ship, order window,
cancelled order and auction room pass a `foot` to `dialog` (`ui/dom.js`), so only the content above it scrolls. At the left of
the buttons, `purchase().note` (`buyFoot` in `ui/shipbuy.js`: loan, missing money, large-fleet or pact cost); in the auction room,
the current bid, the answers and the bid buttons. A new window that sells a ship does the same.

## New builds (`YARDS`, `orderNewShip`)

`newBuildQuote` = `newShipPrice × yard factor` (gross), minus the flag `subsidy` (aid; e.g. CN 12 %, KR 10 %, JP 8 %).
Paid up front, delivered after the yard delay with 60 % fuel; counts in net worth as `ordersValue` meanwhile. The
delivered ship keeps its yard factor in its value (`ship.yardK`) and carries its aid (`ship.aid`): sold within
`NEWBUILD_AID.years` (5), it pays back the unexpired share (`aidOwed`), which is also deducted from the fleet value
meanwhile. Shown in the Neuf tab's hint, the order window and on hover of the « Vendre » button (`ui/sellship.js`).
The Neuf tab opens on the company's own country's yard (`homeYard`: Rotterdam for NL, Shanghai for CN…), else the
cheapest yard; its yard chips and model cards show the delay and price without options. Picking a model (picture, radar
or Commander) opens the **order window** (`orderWindow` in `ui/panel-orders.js`, owner's pick 2026-12-09, as drawn in the
2026-11-28 proposal): the ship on the left as it would be delivered (picture, pros and cons, Caractéristiques, all
redrawn on every tick), the build options on the right, one card each to tick, three to a row (owner's pick 2026-12-23, « Cards with large pictures », over the rows of 2026-12-09 with small ones; `optionRows` in `ui/tech.js`: its
painted scene `yardPic`, see « Painted scenes » below, name, effect, what it adds to this ship's price and delay, a round ✔ on the picture when on; an option the model can't take yet is greyed with the
reason), then the price, resale, delivery, warranty and an optional ship name (24
characters; otherwise one is picked at delivery); at the foot, always in view, the loan or missing-money note and the buttons. The Commander button follows the price through its three states.
The last options ticked stay in `app.form.buildOpts` for the next window.
Each yard is a showroom (owner's pick 2026-12-10, "the feeling of a premium dealership when choosing options"): in the
order window the ship floats in an indoor display basin under two spotlights, in front of the yard's own hall, every
yard in its country's style (`ui/showroompx.js`, `room: 'showroom:<yard>'` on the picture): Yokohama cypress and
paper screens, Shanghai Art Deco, Busan painted beams and silk lanterns, Singapour shophouse tiles and shutters, Dubaï
lattice screens and copper lanterns, Rotterdam brick and Delft tiles, Ras Laffan limestone niches and palm-mat ceiling,
Haifa white modernism and glass blocks, Gdańsk brick Gothic and amber lamps. Through the window, the yard's own harbour
(cranes, skyline, landmarks kept generic); in front, a local object and the yard's seal (a white hull on its slipway, in
the country's colour; never a flag, which would read as a company). The ship is the order's real drawing (generation,
options), its reflection ripples at 8 fps (still when animations are off); both ship styles work.
A ship on order can be followed (owner's ask 2026-12-11, "when i bought a new ship you cannot see anything about it
anywhere"): its row under « En construction » in My fleet has a small picture and opens the order window again as a
build tracker (`buildWindow` in `ui/panel-orders.js`), and so does a 🚧 tag in your colour at the end of the yard's name on
the map (doc 01). In the same hall the basin is drained into a dry dock (`showroom:<yard>@<share>`, share of the delay
gone by, `buildFrame` in `showroompx.js`): the hull goes up in blocks laid from midship outward by the overhead crane
(grey or rust shop primer, no name yet, scaffolding, welding sparks), then the superstructure rises by tiers, the paint
spreads from stern to bow, the scaffolding comes down for the sea trials, and at delivery the basin floods (the showroom
picture). The deck stays bare (`bare` drawing option: no containers). Right column: the five stages (`BUILD_STAGES`:
Coque, Superstructure, Peinture, Essais, Livraison; marks as on the advisors' « La route »: ✓ done, numbers, current in
teal), progress bar, delivery date and days left, the options, the warranty and the price paid. Nothing to decide there:
the order itself does not change.
**Yard specialties** (owner's picks 2026-12-12, "small perks, more or less balanced, to choose one yard"; `YARDS` in
`sim/actions.js`): each public yard has one. Yards read as brands (owner's pick 2026-12-12, « think marketing », city kept
in the name): `ui/yards.js` gives each a made-up company name with its city (Shanghai Yunhai Shipbuilding, Busan Gorae
Heavy Industries, Yokohama Tsuru Zosen, Singapore Lion Marine, Dubai Dhow & Steel, Rotterdam Oranjewerf; national yards
Ras Laffan Gas Yards, Haifa Carmel Shipyards, Gdańsk Bursztyn Yard; checked against real yards, listed in
`tools/i18n-ignore.json`), a company logo and a slogan for its specialty (`yardPerk`). Logos (`ui/yardlogos.js`, owner's
pick 2026-12-13, « think in terms of what a real company would use »; pictograms and illustrated scenes were rejected):
one bold two-tone geometric symbol per yard, drawn from shipbuilding and the brand's name (Yunhai cloud bands, Gorae
whale fluke on a keel line, Tsuru jib as crane bird and T, Lion faceted head, Dhow sail on an I-beam, Oranjewerf midship
section as an O, Ras Laffan three LNG domes, Carmel mount over a bow, Bursztyn amber gem with hull frames), in the
yard's colour (`yardColor`, kept off the victory colours, `--teal` and `--navy`), alone (`yardMark`) or painted on a
riveted steel shield with the short name (`yardPlate`). The Neuf tab's yard chips start with the symbol, the specialty
on hover (`yardChip`), the chosen yard gets a plaque above the ships (`yardPlaque`: plate, brand, city and delay, slogan
in large type), the order windows a tag with the plate in their top-right corner, facing the title, never on the
showroom picture (owner's pick 2026-12-13, `yardRibbon`), and the cancelled-order card shows the symbol; the card, the
window and the build tracker name the brand. Shanghai offers 📦 Cales agrandies, Yokohama ⛽ Moteur économique, Singapour ⚙ Moteur renforcé (and delivers
with full bunkers, `fullTank`), Dubaï ⚓ Faible tirant d'eau (`free`); Busan delivers gas carriers, VLCC, ULCC, Capesize
and giant container ships 30 % sooner (`sooner`, `soonerTypes`); Rotterdam's ships wear 20 % slower all their life
(`wear` → `ship.wearK`, read by `hullWear` in `sim/crew.js` with the Entretien skill: sea wear, trip cost estimates and
crew advice). An express delivery for Dubaï was refused twice by the owner as too strong: delivery-time perks stay
narrow. A free option is always on (`withFree`), costs neither price nor days, is ticked and locked in the order window
(« Offert », `optionRows` `free`), and stays OUT of the ship's value (`ship.freeOpt`, skipped by `techValueK`), so it
never makes a ship worth more than it cost. National yards keep their home perk ([03](03-home-ports.md)); the
specialty of a public yard that is also a national yard (Busan, Yokohama) stacks with it. Order fields: `free`,
`fullTank`, `wearK`, `startShare`.

**Cancelled orders** (« Commande annulée », owner's pick 2026-12-12; `sim/yarddeal.js`, `YARD_DEAL`): about every four
months (`chance` 1/120 a day, one at a time, counted in the open opportunities) a public yard sells a ship whose buyer
walked away: a given model, this year's generation, the yard's free option and half the time one more option already
fitted, 10 % below the yard's price (`cut`), no flag aid, on sale 14–21 days, delivered 20–30 days after purchase
(`build`, shortened by « La flotte complète », which also takes 5 % off the price, `yardDealPrice`). The discount goes into the ship's value (`yardK` = yard factor × 0.9),
like a cheap yard: resold at once it loses the usual 5 %. First come first served: each day a rival may take it
(`aiOdds` 5 %, `aiTakesDeal` in `sim/ai.js`: its model, under its ship limit, cash ≥ 1.5 × the price); unsold, it goes
to a foreign owner (news). Opportunity card (🏗, `ui/opps.js`) with the opportunity sound; « Voir » opens `dealWindow`
(`ui/panel-orders.js`): the yard's hall with the basin half drained (`showroom:<yard>@0.5`), what is fitted, price, resale,
delivery, a name, Acheter (bank loan as for an order). The bought order starts its build tracker at half
(`order.startShare`).

Delivery time = `buildDays` (yard days for this model + paid options), 20 % shorter for the holder of the record « La flotte complète »
(who also pays 5 % less, `newShipK`), fixed at the order ([15](15-victories-honours.md)).
The quote also multiplies by the generation's price (`genPriceK`) and adds the build options (below). Warranty: a
delivered ship gets free repairs for `WARRANTY_DAYS` (365) days (`ship.warrantyUntil`; `repairCost` returns 0 and
`warranty: true`, so the Port call chips, the hull tooltip, standing orders and the AI all see it; the log says
"Réparations sous garantie"). The fleet list shows each order with its generation, option icons and a progress bar.

## Technology race (`data/tech.js`, `sim/tech.js`, `ui/tech.js`, owner's design "direction II")

Every 1 January from 2028 to 2033 the yards show one step (`TECH_STEPS`; owner's pick 2026-12-11: back to one a year after
v0.037's two a year, which felt rushed; the future goods keep their own calendar, one every nine months, below); a ship ordered that year carries every step up to
its order year for ever (`ship.gen`, set at order and delivery; starting fleets are `gen 0`, and a used listing carries
the generation of its build year when it is after 2027, without options: `listing.gen`, priced in, shown as a
"génération N" tag and in the specs, copied to the ship on purchase). Effects
are read off the ship, so tuning `data/tech.js` also changes ships already in service:

| Year | Step | Effect on new ships | Price |
|---|---|---|---|
| 2028 | Coques profilées 🌊 | burn × 0.9 | — |
| 2029 | Moteurs rapides ⚙ | +1 knot for the same fuel | +5 % |
| 2030 | Ravitaillement automatique ⛽ | refuels at every call (`autoFuel`: the automatic refuel on arrival; the player can set a highest price for the whole fleet at the pump, `company.autoFuel`, `AUTO_FUEL_CHOICES`: any price by default, up to a price a tonne, or never; electric ships have their own setting, every port / charging points only / never; owner's pick 2026-12-22: « Just add a limiter to a price for auto fuel »; on departure the automatic refuelling box still buys enough for the trip), **sealed transponder** (no discreet parcels, no dark jobs, no jammer; the shadow AI stops ordering new ships from then) | — |
| 2031 | Voiles rigides ⛵ | burn × 0.85 | +5 % |
| 2032 | Propulsion électrique ⚡ | the Électrique build option (below) | — |
| 2033 | Nanomachines 🔧 | the ship fixes one minor defect every `DEFECT.nanoDays` (30) days, up to 95 % | +8 % |
| 2034+ | Progrès de l'année ⚙ | burn × 0.97 each year (`TECH_YEARLY`) | — |

Knots are a factor on the real speed (`speedMod` = crew skill × `techSpeed` × `defectSpeed`; `realKnots(ship, speed)` is
the speed made good, the one every ETA and fuel forecast uses: `fuelToFinish`, `planVoyage`, `etaOf`, the gauges), shown as "+1 nœud" beside the speed
slider and added to the ship's specs. Burn goes through `burnMod` (equipment × `techBurn`). The value and resale of a
ship keep its generation and options (`techValueK` in `shipValue` and `resaleAt`), so a recent ship resells dearer.
Saves (`sim/migrations.js`): v0.037 ran two steps a year (save version 6). Its saves (`STEPS[7]`) move every generation
already built, on order or for sale, and every future contract's `minGen`, to the year that carries at least the same
steps on this calendar (2028 → 2029, 2029 → 2031, 2030 → 2033, 2031 on → three years later): no ship loses a step, and a
ship may carry a step before its show (a 2029 ship keeps its sails). Saves from v0.036 and before were already on this
calendar: `STEPS[6]` only marks them (`state.genOld`) so `STEPS[7]` leaves them alone.

**Build options** (`BUILD_OPTIONS`, ticked in the order window, kept in `app.form.buildOpts`, stored as `ship.opts`): Moteur
économique (+6 %, +10 days, burn × 0.85), Moteur renforcé (+5 %, +10 days, +1 knot), Cales agrandies (+5 %, +15 days,
capacity × 1.08, `shipDwt`), Faible tirant d'eau (+4 %, +15 days, draft −0.8 m, `shipDraft`, so `fitsPort(p, ship)`
opens more ports and `closedCanals(state, ship)` more canals: the giant container ship at 15.2 m takes Panama, the Panamax bulk carrier
at 13.6 m the Northeast Passage), Classe glace (the `glace` equipment fitted at the yard at half its price, +10 days). Every capacity
and draft check reads `shipDwt` / `shipDraft` from the ship (`fitsPort` takes the ship, or a type id for a model).

**Electric ships** (`ELECTRIC`, option `electrique`: +25 %, +20 yard days; models up to 60 000 t from 2032, bigger
ones from 2035, `optionOpen`; the card says "Pas de version électrique avant 2035" otherwise; a green-city home port is
two years ahead, option and battery, `electricLead` in [03](03-home-ports.md), `ship.elecAhead`). The battery replaces
the fuel tank but keeps its units: `ship.fuel` is charge in tonnes-equivalent, so consumption, gauges, voyages and
running dry use the same code. Capacity `tankOf(ship)` = service burn × `rangeDays` (6 days of sea for a 2032 ship,
+3 per later generation, at most 30 and never more than the model's tank); every tank check reads `tankOf`. Energy
price `eco.fuelPrice(state, port, ship)` = `elecPrice` (55 % of the reference fuel price, following only 30 % of its
moves), times `ELECTRIC.generator` (3) in ports without a charging station (size 1–2: a rented generator, so a ship is
never stuck; said on the pump, in the gauge tooltip and on the departure card). A leg longer than the battery is
refused by `planVoyage` ("Autonomie insuffisante : … la batterie en tient N"), and `checkContract` refuses contracts
out of range at 85 % of service speed, so the AI and the captain never pick them. Each voyage earns virtue
(`ELECTRIC.virtue` 0.5 per month at sea, `earnVirtue`, source "navire électrique"). Screens: "Batterie" tile with the
charge in % "sur N j", the Port call pump becomes "Recharge" (full-charge price, charge in %), the departure card says
"Batterie nécessaire", pros "Électrique : plus de fioul, de la vertu en mer", con "Autonomie N jours, recharge chère
dans les petits ports". The virtuous AI orders electric ships (with the economy engine) once the battery lasts 12 days
(2034).

**Leo Kwan presents the year's step** (owner, 2026-12-31: « Could leo actually introduce new years innovation? »): his face and one line
(`leo` in `STEP_TEXT`, `leoWord(year)` in `ui/tech.js`; three lines take turns from 2034), whoever the player's advisor is, in the show's
window and in both opening acts of the ceremony ([15](15-victories-honours.md)). The line carries no information: gains and catches stay beside it. Since 2027-01-01 it speaks of the
machine in today's tech words (cookies, a subscription, the charger, an update), no longer of Leo (owner: « I feel leo should have something else but always
talking about him », « you can use techy stuff as well »); two of the nine are the owner's own. The ceremony has room for about 105 characters.

**Screens**: the January note `techshow` opens the ship show (`techShowDialog`: timeline of steps done, this year's
step and next year's (the code shows several if a year has more), gains and catches in words, a line on the « dernier cri » trust bonus, figures on hover; "Voir les navires neufs" opens the Neuf tab; the 1 January ceremony of a parade year has no such button, [15](15-victories-honours.md)). The Neuf
tab starts with a strip (generation, step icons, price rise, a 🏗 button to reopen the show, the sealed-transponder
warning in red), then the yards; cards and the order window show the generation's real figures
and its pros (`shipRoles` with `ship`: burns less, faster, refuels itself, repairs itself, enlarged holds, shallow
draught; con: sealed transponder, which also hides the discretion scale). The ship sheet has a Génération tile
("classique" for gen 0, "sous garantie" under it while the warranty runs). The AI orders the same way; the virtuous AI
renews earlier (`AI_RENEW`: ships replaced from 12 years, new ships ordered from 10 M$ of cash, see [16](16-ai.md))
with the economy engine.

**Look of new ships** (`ui/futureships.js`, owner's pick "new generation", lifted step by step): the drawing follows
the ship's generation and options through a drawing key, `artKey(type, gen, opts, look, paint)` → `type` (gen 0 and anything
before 2028: today's art, unchanged), `type~2` (its look 2, see « Looks » above; it combines: `type~2@n`), `type#busan2` (a yard's paint, always last: `type~2@n#busan2`), `type@n` (2028–2030: X-bow, enclosed
bridge, teal boot and trim; the hull keeps its model's own colour, owner's pick 2026-12-23, over the pale hull `#eef0ec` every
model shared until then; the LNG carrier, car carrier and refrigerated ship are white by their own livery), `type@s` (2031 on: the same plus rigid wing sails with company-colour tops, `SAILS` per model; the
containerships, the LNG carrier and the heavy-lift ship have none; a look has its own in `LOOKS`; a sail never takes the last crane
of a model with `gear`) or `type@e` (Électrique option: no funnel, company
colour and emblem on a band across the house, solar panels on hatches and house roof, a teal battery bay, slim hull
on hydrofoils `lift: { kind: 'foil' }`; the coaster hovers on an air cushion with ducted fans and one crane, `HOVER`). `artOf(key)`
derives the `SHIP_ART` entry (cached), so every drawing path takes the key in place of the type id: broker cards and
the order window (`gen`, `buildOpts` on `shipMarkup`), the ship sheet and fleet thumbnails (`artForShip`), the office
model, map ships (`shipmesh.js`: the same parts in 3D, for its three views)
and event scenes (`sceneShipOf` → `art`; a lifted ship shows no antifouling keel on a slipway or in a storm). Both
styles (fine, chunky) draw them. Age shows as rust and dents only on electric ships (no smoke).

**Name on the hull** (`pixelship.js`, every detail view and the event scenes, in both styles): painted near the bow,
following the sheer, over rust. Each letter keeps one bare hull row above it (under the trim, which climbs in steps
toward the bow) and one below it, plus two columns at its sides, or a line glued to a letter misreads it (a T
underlined reads I, « TIIANIC » in a scene). The whole name moves as one block to fit. Owner's pick 2026-12-12: the
name stays at the bow, whole; where the hull is too shallow, the white boot-top line (and the boot under it) gives way
under the letters, and a short piece of that line showing through a laden hull is cleared near the name (it read as
an underline). Only a hull too shallow even then moves the name aft, a few pixels as a rule; on a dark hull light
letters may then touch its dark bottom edge, and as a last resort (laden small ships at scene size) the name drops
its accents and cedilla rather than vanish.

At sea, the other tabs of the ship sheet show the voyage itself (owner's pick 2026-12-22, `ui/livingsea.js`): the coast left
behind, the capes passed, the coast ahead, the real weather on the ship and the real ships close by; see `living.js` in
[01](01-architecture.md). In port, the same tabs show the same ship at the quay of the port it is in (owner's pick 2026-12-22,
« Same ship, at its quay »): same size, same pixels, same place in the frame, so it does not change when it arrives. With
animations off or without a graphics card, both give way to the fixed side view.

**Into the dry dock** (`ui/livingdock.js`, owner's pick 2026-12-23, « A: Into the dry dock », over the camera turning around the
ship to the bow view): in a port with a shipyard, the Chantier tab goes on from the quay picture, same ship, same size, same
pixels. The first time the tab is opened during a call, a film of about 4 s plays (`DOCK`): the quay slides by and the dock
comes in, the gate closes, the water runs out, the ship settles on its keel blocks and shows its red hull, propeller, rudder
and bulb (a hydrofoil its legs and wings, a hovercraft its skirt). After that, and until the ship calls somewhere else, the tab
opens straight in the dock. The dock is the port's own: same hour, weather, background and gulls as the quay picture; the
right side is full of yard equipment (owner's rule). **Workers, scaffolding and welding sparks appear only while the yard works
on the ship** (`WORKS`: repair, refit, installation, recommissioning), because sparks mean repairs. Without a shipyard in the port, the tab
keeps the quay picture. With animations off or without a graphics card, it keeps the still bow view below.

**Seen from the bow** (`ui/shipbow.js`, owner's pick 2026-12-13): the Désarmé tab of a laid-up ship (and the Chantier tab when the
living pictures are off) shows the ship from the bow at about 20° instead of the side view: moored at a terminal quay in port (berth and yard by type: cranes and sheds, gantries
and container blocks, stockpiles, loading arms and tanks, car park; the quay runs out of the frame and the port fills
the right side, owner's ask), in open water at sea, so the picture follows the ship's status. The hull sits in the water with its reflection and
the sea runs to the camera's horizon (owner's ask: nothing floats). Electric ships rest on the water at the quay; at sea
the hydrofoil is the one hull lifted on purpose (steel struts into the water, spray, shadow, no mirrored hull, lift ×1.6
`LIFT_EX` so it reads) and the hovercraft sits on its skirt in a spray ring. Drawn in finer pixels than the side view (owner's pick 2026-12-14: the diagonal keeps the pixel look). The company
shows on the funnel (colour, band, emblem); the hull name stays on the side view (unreadable at that angle). The picture is drawn off the page (`ui/shipbow-worker.js`), so the tab opens at once on the side view; while the bow view is drawn, a harbour mist (`ui/shipmist.js`) creeps in from the bow end, the view changes under it, and it
clears onto the bow view, quay first, in a little under 3 s. It only plays when the picture is not ready yet (a ship's first opening, or after its look changes: docked
or at sea, laden or empty, a tenth of wear); otherwise the bow view shows at once.

**Future goods and contracts** (owner's design: new goods reserved for newer ships, better paid). Eight goods arrive
one every nine months, on the 1st of their month (`future: 'YYYY-MM'` in `data/goods.js`, one per hold family; owner's
pick 2026-12-11 "so it's better spread", after all by 2030 in v0.037 and one or two a year 2029–2033 before): silica
sand 🏜 (bulk) January 2028, modular data centres 🖥 October 2028 (« Data center modulaire », renamed 2026-12-14 so the goods tile fits), metallic glass 🪟 July 2029, wind turbine blades 🌬
April 2030, liquid hydrogen 🫧 January 2031, green methanol 🌱 October 2031, mRNA vaccines 💉 (perishable, useful goods:
virtue) July 2032, grid batteries 🔋 April 2033 (`goodOpensAt`, `goodOpen`, `goodGen` in `sim/tech.js`). The day one
arrives, `goodsArrive` (`sim/game.js`) puts a news line and a `newgood` note (`good`, `text`) for each human company
(`ui/notes-world.js`: the scene `newGood`, once even with several players, a short film per good drawn in `ui/bigwares.js`:
where it is made, the good up close, the first lot on a ship of the good's year, `goodGen`; « Marchés » opens the good;
scenes off, or ☰ → Scènes « Événements du monde » off: a toast, no pause);
each good once (`state.goodsOpen`; a loaded save starts with the goods already there, so nothing replays). They never
reach the markets (`MARKET_GOODS`: no price, no trade); once arrived, Markets shows them on their own shelf,
« Marchandises d'avenir », with their routes and the ships they need instead of prices (`futureSlate` in `ui/marketslate.js`,
where the film's « Marchés » button leads); each exporter in `FUTURE_ROUTES` (no embargoed country) offers one contract at a
time (`FUTURE_CONTRACTS`: pay × 1.4), only for ships ordered in the good's arrival year or later (`minGen`, doc 05). Six of
the eight carried on real voyages take the record « Tout l'avenir à bord » (counts as two; its holder's contracts of the
future pay 20 % more), see [15](15-victories-honours.md). Their drawings, and the
rigid sail ⛵ and electric ⚡ step icons (also the Électrique build option), are in `tools/icons/more.mjs` (owner's OK
on samples, 2026-11-28); the emoji were picked so the system fallback still makes sense.

**Trust bonuses** (`TECH_TRUST`, `techTrustBonuses(state, company)` → `[{ src, value }]`, the owner's maximums: do not
raise them): recent fleet up to +10 (share of the fleet's capacity under 3 years old, half for 3–8 years, electric
counts double, share capped at 1) and future contracts +2 per on-time delivery in the last 365 days, up to +8
(`company.futureDone`, times of those deliveries, pruned at each new one). On top of them, « dernier cri » (owner's pick
2026-12-11, "an invention buff on the trust"): each ship in service ordered this year, so carrying the last show's step
(`ship.gen` ≥ the current year, from 2028), adds `latest` (+1), up to `latestMax` (+3); at the next show it is last
year's model and the line goes. Said on the ship show. They feed the trust target of the "trust vs
rivals" rule (`trustTargetBonuses` in `sim/trust.js`, doc 13), which shows each line in the Guide and the quarterly
report.

## Selling, lay-up, reactivation

- Sell in port or laid up: `salePrice` = `shipValue × 0.95` minus any new-build aid still owed. A **detained** ship can be sold on the spot (unused
  share of the forced repair refunded, extra repairs ordered during the detention included) — rule 2.
- Lay up (empty holds): status `laidup`, crew × 0.2, opex × 0.3, no insurance change.
- Reactivate: `20 000 + 3 × opex`, 48 h `réarmement`.

## Condition and the defects logbook (`data/defects.js`, `sim/defects.js`, `ui/logbook.js`; owner's picks 2026-12-19)

Owner's brief (2026-12-19, from a player's feedback): instead of one % bar, a list of issues that stack up on each part
of the ship, small wear piling up to a problem, each issue with its own effect at sea; the condition stays one number;
smaller yards fix only some parts. Full spec: the « Carnet d'avaries » doc
(https://claude.ai/artifact/LcvEJ7UmjewCn2FQd5hS7X), « Build as proposed » 2026-12-19 01:53 UTC.

- **The logbook** (`ship.defects = [{ id, s, t }]`: `s` 0 minor / 1 serious, `t` the hour it appeared or worsened). Three
  parts (`PARTS`): Coque, Machines, Pont et sécurité, each drawn in `web/img/parties/` (the same ship, the part in
  colour). 28 defects (`DEFECTS`), each with its part, minor name, serious name (`worse`; none: it never worsens), its
  effect `fx` [minor, serious] and, for most, the incident it causes (`inc`) with its own story line (`text`). Some exist
  only on some ships (`who`: reefers, dry holds, tankers, container ships, ships with cranes); « Coque rouillée à vue »
  only once the hull has 3 other defects (`minRest`). Three hull defects are born serious and only after an incident
  (`born`: Tôles enfoncées, Fissure de structure, Quille et bouchains abîmés).
- **Condition** = 100 − `DEFECT.pts` per defect (3 a minor, 6 a serious), recomputed on every change (`syncCondition`).
  Everything that read the condition still does: insurance `SEAWORTHY` 40, storm sinking `STORM_SINK_BELOW` 22, the
  inspection threshold 55/62 (`inspectionThreshold`), the sinking odds, the ship's value. Speed no longer follows the %
  (the old `SLOW_BELOW` 50 is gone): only engine defects slow a ship.
- **How defects come**: wear fills each part (`ship.wear`, points since its last defect) and every `DEFECT.wearStep` 3
  points add one (`wearPart`): one drawn by weight `w` among those not there yet, else the oldest minor of that part
  worsens. Each part's wear is × `hullWear(ship, part)`: the crew skill that looks after it (hull and deck: Spécialistes
  de l'entretien; engines: Mécaniciens experts; −6 % per rank) × the Rotterdam yard's `wearK`. Hull: `wearPerHour ×
  PARTS.coque.share` 0.4 at sea, plus the storm wear at force ≥ 9 (and in the
  ice near a seasonal port, a ship without ice class may get « Quille et bouchains abîmés », 30 %). Engines: share 0.35
  × (speed / service speed)², so full speed wears them. Deck: `DEFECT.handHour` (1) sea hour of wear per hour of loading
  or unloading. Incidents (`incidentDamage` in `sim/incidents.js`) turn their condition points into defects of the part
  they hit, starting with the defect that caused them (it worsens) or the usual one (`HIT`: a grounding may leave the keel,
  a force-10 storm a structural crack); hurricane crossings hit the hull (`crossingHit` in `sim/hurricanes.js`, a structural crack at force ≥ 10). A minor left `DEFECT.worsenDays`
  180 days turns serious (`worsenDue`, daily, not while laid up), with a warning `warnDays` 30 days ahead. Each new defect
  writes a ship-log line; a new 🏛 one also a notification.
- **Effects** (`fx`): `fuel` (burn +share, `defectBurn` in `burnMod`), `knots` (lost knots, `defectSpeed` in `speedMod`,
  never below half speed), `odds` (× an incident kind's weight: machine, incendie, abordage, echouement, voie_eau,
  gros_temps, froid; `wet` dry cargo and `boxes` containers in heavy weather; `iceLeak` leaks near seasonal ports; and two
  incident kinds that exist only through a defect: `gite` a leaking ballast, `blackout` the generator), `load` / `unload`
  (handling time +share, `handlingK`), `depart` (a failed start, 6–12 h, `DEFECT.departDelay`), `moor` (a mooring line
  snaps on arrival: 6 h and a 15 k$ port bill, `moorDelay`, `moorBill`), `virtue` (« Coque rouillée à vue »: 💚 −1 per
  call at an image port, `virtueHit`). The old age-and-condition multiplier on incidents (`wearRisk`) is now age only
  (`ageRisk`); the logbook multiplies kind by kind. When an incident is drawn, a defect that causes it may claim it
  (`causeOf`: the stronger its effect, the likelier), tells the story and worsens.
- **🏛 defects** (`legal`, all on the deck: Extincteurs périmés, Canots et radeaux à réviser, Câblage usé, Détecteurs de
  gaz défaillants): a worn ship that inspectors board is immobilised only if it has one (or, under the council measure
  « Inspections dans tous les ports », any serious defect: `holdingDefects`, `holdSerious`). See [09](09-sea-risks.md).
- **Yards by size** (`YARD_PARTS`, `fixHow`): a small yard (`repair` 1) fixes the deck and minor engine defects; a medium
  one (2) every engine defect and minor hull ones, and patches a serious hull defect back to minor at `DEFECT.patch` half
  price (« Tôles rapiécées »…); a large one (3) everything. A port without a yard: nothing, except the flown-in team of a
  detention. Rows a yard can't fix name the nearest yard that can (the large-yard notice lives in those rows, not in the
  notifications: owner's spec, no alert noise).
- **Price** (`defectJob`): points × `pointCost` (`price × 0.0011` per point) × `DEFECT.depth` (1.15 minor, 1.45 serious) ×
  the part's index (`partIndex`: hull follows steel, engines follow machinery, × yard load) × `REPAIR_FACTOR` (1.25 /
  1.0 / 0.85 by size) × `DEFECT.specialty` 0.8 on the yard's specialty part (`yardSpecialty`: large yards the hull; small
  and medium yards alternate engines and deck within each sea). Time: 0.12 day per point (× 0.8 at a large yard), + 2
  days in dry dock (`dryDockDays`) for a serious hull repair, at most `FAST_REPAIR_HOURS` with Entretien rank 3. Free under
  a new ship's warranty (`repairCost`).
- **Repairs** (`act.repair(state, id, target, ids)`): the player ticks defects in the logbook; AI, standing orders and the
  refit repair « up to N % » (`idsToReach`: 🏛 first, then serious, then oldest, only what this yard fixes). Jobs wait in
  `ship.repairJobs` and leave the logbook when the work ends (`applyJobs`, `finishRepairs` in `game.js`; a save's old
  `repairTo` is finished on the most urgent defects). A detained ship can tick more while held (`repairQuote` on
  `afterWork`: jobs already paid are never priced twice), see [09](09-sea-risks.md).
- **On board**: the Atelier de bord fixes one minor engine defect every `DEFECT.atelierDays` 7 days at sea; Spécialistes
  de l'entretien at rank 3 one minor deck defect every `DEFECT.crewDays` 14 days, at sea or in port, 🏛 first; nanomachines
  (2033+ ships up to 95 %, retrofitted ones up to `SELF_REPAIR.fitted` 80 %, `selfRepairMax`) one minor every
  `nanoDays` 30 days (`onboardFix`). The ice class keeps the keel safe in the ice.
- **Used ships, auctions, old saves**: a seeded logbook that gives the listed condition (`seedDefects`, `listingDefects`:
  the same for the same listing or auction id, so the inspect window shows the logbook of the ship you will get), listed
  conditions rounded to the 3-point step (`stepCondition`); save version 9 seeds every ship (`migrations.js`).

**On screen** (`ui/logbook.js`, owner's picks 2026-12-19): the logbook is on the Chantier tab, and pops up from the condition tile in the ship header (`openLogbook`, any
tab). Top line: count, « dont N graves », the 🏛 legend, what this yard repairs. Three columns, one per part: its picture,
a neutral count disc, the yard's specialty tag (−20 %), then one row per defect: a tick box when this yard can fix it,
a dot (minor / serious), its name, its effects in short (« Incendie ×1.5 », hover: a sentence), the tags « 🏛 immobilisé si
inspecté » and « grave dans N j », and its price (or « rapiéçage · X », « en cours », or the nearest yard that fixes it).
Under each column, the gear that helps that part, in green (`benefits`: double hull, ice class, workshop, eco propeller,
rotors, Mécaniciens, protection, Logisticiens, Entretien, nanomachines). Footer chips: 🏛 / Graves / Tout cocher / Décocher,
« État après : N % », and « Réparer N avaries · cost · time ». Entretien crew pre-tick the 🏛, serious and soon-worse
defects (and the advice's urgent ones). The broker's inspect window and the auction room show a read-only list
(`listingLogbook`); broker cards say how many defects are serious and what repairing **everything** costs (`listingWear`). The fuel pump (`ui/pump.js`) pops up from
the fuel tile in port (`openPump`; the tile carries « Faire le plein » when the tank is under 95 %).
The Trade tab fills the tank too, before a purchase (« ⛽ Plein + max comptant », [06](06-trade-tenders-finance.md)).
Thresholds have one definition each in `sim/incidents.js`: `inspectionThreshold`, `STORM_SINK_BELOW` 22 (and
`SEAWORTHY` from `insurance.js`).

## Yard surveys and end-of-life refit (`sim/survey.js`, `SURVEY` in `data/ships.js`, owner's design 2026-11-28)

Every 5 years from its build date a ship needs a yard survey (`ship.surveyDue`, set by `createShip` through
`firstSurveyDue` in `core.js`: the next 5-year mark, at the earliest `grace` days away).
- **Where and when**: any port with a repair yard (`repair ≥ 1`), from `SURVEY.early` (180) days before the date;
  doing it early does not shift the calendar (`nextSurveyDue` = max(due, now) + 5 y). Action `actions.survey`, busy state
  `'inspection'` (stopped, `STOPPED` in `core.js`).
- **Price**: a share of the new-ship price that rises with age (`SURVEY.share`: 0.5 % at 5 y, 1.2 % at 10, 2.2 % at 15,
  3.5 % at 20, 5 % at 25, interpolated), times the yard's `REPAIR_FACTOR` and `repairIndex` (steel, yard load). Age is
  "age at the due date, scaled to a 25-year life" (`surveyAge`), so the two vintage models (life 45) age slower. Days:
  `4 + 0.5 × age` (× 0.8 at a level-3 yard): about one to two weeks. The shares are about a third of the first idea
  (1 % … 10 %): starter ships are 22–26 years old and their survey would have cost nearly their price (rule 3).
- **End of life** (scaled age ≥ `refitAge` 25, i.e. 25 years for most models): the survey becomes a **major refit**
  (`refitDue`, busy `'refonte'`): `refit` 5 % + `refitStep` 1.5 % per 5 years beyond, plus the repairs up to
  `refitTo` 90 % (`repairCost`), 30 days, only at a medium or large yard (`repair ≥ 2`; every text says « un chantier moyen ou grand »). The alternative is selling the ship (shown
  next to it). The AI sells when the refit costs more than `AI_REFIT_MAX` (1.5) × the ship's value after it.
- **Grace before the first date**: new builds 5 years; starter listings (`listing.for`) `graceStarter` 730 days (the seller
  had it surveyed); other used ships and auctions `graceBuy` 45 days; saves from before v0.013 `graceSave` 180 days
  (`fillDefaults`). `actions.listingGrace(l)` gives a listing's.
- **Rule 1**: one reminder in the important notifications `SURVEY.remind` 60 days ahead (watch, owner's call: two was one
  too many), which offers "or sell it before" with the ship's sale value today (`eco.salePrice`), then an urgent
  "overdue" line (`surveyStage`). The alert key ignores money units, so a value moving from "998 k$" to "1 M$" does not
  bring the reminder back as unread. Automation (rivals, regular line, captain) heads for a yard `SURVEY.sail` 30 days
  ahead; a header one-liner on the ship sheet, the date under Age on the sheet, a
  "Inspection au chantier" / "Grande refonte" section in the Chantier tab (date, estimate, buttons when open; the alert opens that tab), and the next
  date and estimate on a broker card when due within a year (always in its inspection window).
- **Overdue**: shippers refuse the ship: `checkContract` returns `LATE_SURVEY` and `buyCargo` refuses (no contracts, no
  trade, no bargain lots). Signed contracts and cargo already on board are honoured; the ship can sail empty to a yard.
  Gangs do not care: parcels, dubious lots and dark jobs stay open (grey trade).
- **Certificate of convenience** (`fakeQuote`, `actions.survey(…, { fake: true })`): in any port of an embargoed country,
  no yard needed, one day, `SURVEY.fake.share` (a third) of the survey price (a refit "certified" this way repairs
  nothing), virtue −3 (`'faux certificats'`) and `onDirty`. It counts as a survey (`surveyDue` moves on) but leaves
  `ship.fakeCert {t, port, due, refit}` until a real survey. Every strict-flag call may find it (`certRisk` /
  `certCheck` in `incidents.js`, `SURVEY.fake.odds` 15 % × `RISK.inspections`): detention while a real survey (or refit)
  is done at `urgent` × 1.25 the price, fine `max(200 k, 10 × gt)`, trust −3 (`'détentions'`), stain; the detained ship
  may still be sold (refund of the unused share, as for any detention). Shown before the contract and the departure
  (`certLine` in `ui/risk.js`), on the ship sheet and in the notifications when bound for a strict port. AIs (only the
  shadow leaning buys these) and standing orders avoid strict ports with a fake certificate (`strictRisk` = single hull or
  fake certificate).

**What defects cost** (owner, 2026-12-22: « correct the gauge. also, show the penalties due to the ship's issues »): under
the hull bar of the ship sheet, `defectTotalsEl` (`ui/logbook.js`) adds up every defect: extra fuel and lost knots in red,
then « +N autres effets » (all on hover, the logbook on click). The departure card and the Voyage tab say what they
cost on this trip (« Avaries sur ce trajet : +0,4 j de mer, +13 t de carburant », `defectLoss` in `ui/gauge.js`), and the
Voyage tab writes the real speed after the speed strip when it differs from the ordered one (« réelle : 14,5 »), and always the virtue the voyage brings at that speed (« 💚 +0,4 », [13](13-reputation.md)). The gauge forgot the lost knots until v0.061 and
promised an arrival the ship could not make.

**A ship's year** (owner's pick 2026-12-22, « Add all five »): the Navire tab opens on what the ship earned this
year, how much it sailed laden, what held it back and its serious defects (`shipRecap` in `ui/recap.js`, [18](18-first-game.md)),
then its sheet, its income and expenses since bought (the result too, unless the card on top already counts since the purchase:
`recapPeriod`; the share of miles sailed laden is on that card only), what makes it different, lay up or sell, and the list of events, folded.

**Head of the ship sheet** (owner's pick 2026-12-24), the same on the six tabs: the picture across the whole panel with a black edge, then
condition and fuel side by side under it, « Faire le plein » at the right of the tank (under it in a narrow panel). The ships of the Fleet
list stay bare, without sea or sky (« I think the ships without the sea and sky is better »).

**The Fleet list** (`ui/fleetrow.js`, owner's pick 2026-12-29, « Voyages »): one row per ship, placed on a dashed line at the point her
trip has reached (`voyage.progress` over the length of the route, to the hundredth). The part already sailed is in the company's
colour. On the left the port she left, or the one she is in; on the right the port she is bound for and the arrival (day and
month; red when the contract will be late; « deliver by » is on hover), or what she is doing alongside and for how long. Ships at
sea are listed by arrival, the next one first. Above the line: name, badges, model, the cargo as an icon (« À vide » when empty),
and on the right her profit per day (`shipFigures`, the figure of « Gains et revente »; « — » while it is too early to judge).
A sentence appears only when the row can't tell it by itself (`oddity`: canal blocked, breakdown, ice, seizure, kidnapped crew,
standing orders). The fleet's profit per day is beside its value, under the title.

**Gauges** (`ui/gauge.js`, owner's pick "option A"): the hull bar is marked with a notch at each threshold (red once
crossed), its hatched end is the wear expected by arrival, and its caption names the next threshold (🏛 inspections,
🛡 insurance, 🌊 storms) or the most serious one already crossed ("sous 🛡 40 %"); its hover gives the logbook counts and
about how many new defects the voyage adds. Ships that lost a knot or more to engine defects smoke on the map
(`SOOT_KNOTS` in `ui/mapships.js`). Fuel is a graduated
vertical tank: the blue line and arrow are what the current leg needs (at sea: `fuelToFinish`; in port with a planned
departure: `planVoyage`), a red hatch shows the shortfall, and the caption reads "arrivée +N t", "manque N t" or "N j de
mer". In port, when the planned departure will buy the missing fuel by itself and the cash covers it (`topUp`), nothing is red:
the caption reads "plein au départ". « Ravitaillement automatique » is only the name of the 2030 technology. Hovering gives the details (thresholds, condition on arrival, repair price here, the speed that is enough when
short). Used in the ship sheet header (beside the picture, tonnes and capacity only), every fleet row (there the captions show only when something is wrong), and the Port call pump, where the tank
replaces the old dial, fills with an animation, and a chip "Assez pour <port>" buys the leg's need + 12 % (the
automatic refuel's margin, `fuelForLeg`).

## Crew levels (`CREW_LEVELS`)

| Level | wage | safety (incidents, sinking) | info (estimates shown) | fight (piracy defence) |
|---|---|---|---|---|
| 0 formation de base | ×1 | ×1 | a word | 0 |
| 1 formation avancée | ×1.35 | ×0.85 | rounded figures | 0.8 |
| 2 formation d'élite | ×1.8 | ×0.7 | exact figures per voyage | 1.0 |
| 3 vieux briscards | ×1 | ×0.6 | exact figures | 1.3 |

**Training** (owner, 2026-12-29: « Instead of calling it basic experienced and Veteran, let's call it training … it could take a few days, but it
can be done while navigating »; his pick « 5 days, then 10 more »). Going up is a training (`setCrew` in `actions.js`, `TRAINING.days` in
`sim/crew.js`): 5 days for Advanced, 10 more for Elite (Basic to Elite: the first, then the second), started in port or at sea; the ship keeps
working. The price, 30 days of the wage difference (`crewChangeFee`), is paid at the start; the new level and its wage begin at the end
(`trainingHour`, each hour in `shipHour`), with a short message (`trained` note) and a line in the ship's log. `ship.training = { to, until }`
(null when none); Elite can be added while Advanced is under way. Going down a level: in port, at once, not during a training. Computer players
follow the same rule (they start theirs in port). Not balance-tested. The Crew tab shows days and price on the button, then « encore N j ».
Petruța gives the Advanced training and Viktor the Elite one, whoever the player's advisor is (`TRAINER` in `sim/specialty.js`; owner,
2026-12-31: « We could also make Petruța appear for the first crew training, and Viktor for the second one »): their face beside the button, and
one line in the talking box the first time each is paid (`trainerWord`, once a game, kept in `advisor.heard`).

Level 3 is never trained for: it comes free (base wage) when the Vieux briscards skill reaches rank 3 (`unlock: 'briscard'`, gated in
`setCrew`), and is shown locked in Port call → Crew until then. If the rank drops (poaching, `loseBriscardPoint`),
`checkBriscards` puts the crew back to its former level (`ship.crewWas`; a training paid for but not finished counts as done). Crew level also sets discretion
(`crewDiscretion` 1 / 0.9 / 0.8 / 0.75 on customs and patrols), XP speed (`learnRate = 1 + 0.25 level`, × 1.15 with the IA de bord), crew
ransom size, and how precisely the screens give estimates (`info`): risks (`ui/risk.js`), customs odds
(`riskWords`), dispute odds (`oddsWords`, receipt), what each destination pays (Set sail list: contract count /
best pay rounded / exact best profit per day with the empty run there, `destPayInfo` in `ui/intel.js`). Wherever
only a word is given, a muted line says a better trained crew would put a figure on it (`crewHint`). Facts
about your own company (books, values, records, loan room) are always exact.

## Crew experience and skills (`sim/crew.js`)

A new crew starts at 0 XP, or with 2 points for a company with the deed « École de la mer » (`newCrewXp`, [15](15-victories-honours.md)).
XP = days at sea × learnRate × the seafaring-nation home perk (`seaLearnK`, [03](03-home-ports.md)); points at `XP_STEPS` 60, 150, 270, 420, 600, 810 days (6 points, enough to max
two skills; max rank 3 per skill); with the IA de bord, two more at 1 050 and 1 320 days (`xpSteps`). XP stops at the
ship's last step (`xpCap`). `crewMaxed` = the 6 base points earned (an automation gate and « École de la mer », never harder with the IA).
**Grain for the empty granary** (owner's pick 2026-12-28): 30 days per trip, the same way (`giveXp`), once the granary is full
([19](19-trident.md)).
**New port** (owner's pick 2026-12-22): the first deal the company makes in a port (contract signed or delivered, cargo
bought or sold, parcel carried: `onPortDeal`, `sim/honours.js`, the moment that also gives trust and counts for « Toutes
les escales ») gives `PORT_XP` 5 days of experience to the crew that makes it (`giveXp`; flat, no learn rate, stops at
`xpCap`). Once per port and per company, home port excluded, so 65 × 5 = 325 days at most in a game; ports that come with
a buyout give nothing. The computer players get it too and do not chase it. A point earned that way in port sets
`ship.crewUp`, and the next hour announces it like one earned at sea (`crewPoint` in `game.js`; no message if the player
has already picked the skill). Shown in the hover of « ✚ nouveau port » (Set sail list), the hover of the skills line in the
Équipage tab, and the ship's log; no pop-up. The Équipage tab counts « jours d'expérience », not days at sea.
Automation gates (owner's call, [08](08-voyages-routing-ice.md) standing orders): the regular line needs
advanced training or better with `crewMaxed`; the captain at the helm needs crew level 3 (vieux briscards). A basic crew means
every order by hand. Player assigns; AI
auto-assigns by ship family (`aiPriority`) and never takes Vieux briscards.

| Skill | Effect per rank |
|---|---|
| combat | +0.6 piracy defence (boarding and fight); rank 2 (`FIGHTERS.watch`): armed lookouts spot pirates from afar, + `FIGHTERS.look` 2 in the approach phase on every voyage (`lookout`, [09](09-sea-risks.md)), on top of the anti-piracy protection and hired guards; counted in the ship's defence figure (`defence` in `sim/equipment.js`), « vigies +2 à l'approche » on the crew line of the Chantier tab, 🔭 on the departure's pirate line and « 🔭 Vigies de vos combattants » in the battle report (owner's pick 2026-12-21: they replace the razor wire the crew used to put up, gone with the separate wire item in v0.043; that wire only helped ships without the protection); rank 3: each repelled attack earns an insurers' bonus = `FIGHTERS.reward` 60 % of a looting (40–140 k × size, `repelBounty`, [09](09-sea-risks.md)), owner's pick 2026-12-05 ("insurers never pay the whole risk avoided"), only if the ship is insured (owner's call 2026-12-05: a plan with hull cover and seaworthy at departure, `coverage`); the first thing compared in a crew brawl on the quay (`sim/brawl.js`, [09](09-sea-risks.md)) |
| entretien | hull and deck wear −`CREW_CARE.wear` 6 % (`skillWear(ship, part)`; owner's pick 2026-12-19: engines are the Mécaniciens' part); from rank 1, advice on repairs (below); rank 3: every repair done in `FAST_REPAIR_HOURS` 12 h (`fastRepair`, applied in `eco.repairCost`, so also to the repair part of a detention, the AI's repairs and standing orders) and the crew fixes one minor deck defect every `DEFECT.crewDays` 14 days, free, at sea or in port, 🏛 first (`onboardFix`) |
| mecanique | speed +`CREW_CARE.speed` 1.25 % at the same setting (1.5 % before 2026-12-19: the owner's slight nerf when they took the engine wear); engine wear −`CREW_CARE.wear` 6 %; they fix nothing; from rank 1, advice on refuelling (below); rank 3: a tick « Plein complet automatique au départ quand c'est une bonne affaire » (`ship.fuelDeal`, off by default, `act.setFuelDeal`; `fuelDealOpen` / `fuelDealOn`) |
| contrebande | customs detection −12 % |
| logistique | loading/unloading −8 % (the ship's status line says « logisticiens −N h » while loading or unloading cargo still aboard); capacity +`STOWAGE.hold` 2 % (`skillHold` in `shipDwt`, `sim/tech.js`: better-stowed holds, stacks with the bigger-holds build option); rank 3: port dues −`STOWAGE.fees3` 25 % (`portFeeShare`, `eco.shipPortFee`: charged on arrival in `game.js`, and in `planVoyage` and `intel.js` estimates), owner's pick 2026-12-05 |
| negociation (Beaux parleurs) | penalties, reserves, withholding, renegotiation −`TALK.cut` 25 % at collection, the receipt shows the sum saved; +0.05 prospecting; rank 3: prospecting at once with +`TALK.prospect3` 0.10 odds, a bad-faith dispute talked down on the spot, late payments half as long (announced on the contract card). Details in [05](05-contracts-clients-payments.md). Owner's pick 2026-12-05 |
| briscard (Vieux briscards) | rank 1: the ship sheet (Contracts tab) names the best deal within reach (contract or golden deal anywhere, tender via its best source, trade from here) by profit per day, tagged « ★ affaire en or » only when the deal is golden for this ship (`gold` from `contractOffers`, doc [05](05-contracts-clients-payments.md)); rank 2: for each city tender the ship can serve, the 3 closest ports to buy from (price, days, margin), and a « Préparer ‹navire› » button on the tender cards (owner's pick 2026-12-07, `PREP_RANK` in `ui/intel.js`; see [06](06-trade-tenders-finance.md)); the advice card's « Acheter » / « Y aller » rows prepare the ship the same way; rank 3: the trend of the sale price on arrival (▲ probably higher, ■ steady, ▼ probably lower; fixed for a tender reached in time) on every trade screen and the advice card, everyone else seeing only today's price (owner's pick 2026-12-02), and the crew becomes level 3 (skill text: « l'équipage sent la tendance… Niveau 4 d'équipage débloqué »). Estimates from `sim/intel.js` ([06](06-trade-tenders-finance.md)) |

### Crew advice: fuel and repairs (`sim/advice.js`, `ui/intel.js`, owner's pick 2026-12-04)

Mécaniciens experts and Spécialistes de l'entretien, from rank 1, advise where the choice is made, each on a card
with the skill's portrait (`.card.intel.tip`, like the Vieux briscards card): the fuel card in the pump window, the repair
card at the top of the Chantier tab's Réparations (option A "next to each button", the owner's pick over one card at the top).
The button they advise carries the game's green tag « conseillé » (`advisedTag`, `.tag.good`; Design coordination
review: no new chip style). Verdict colour: green for a good deal, amber for dear or better elsewhere, red when the
hull cannot wait. No grade bars next to the crew name (bars mean a rank elsewhere). Both compare with the destination
of a queued departure, else the one picked in Set sail, else the ports within reach. AIs get no advice (they price
everything already); the captain at the helm uses the rank-3 tick like a player's departure.

- **Fuel** (`fuelAdvice`): today's price here against the expected price at the destination on arrival
  (`eco.fuelPriceAt`: the world price, the fuel premium and the port's swing fade as in `quoteTradeAt`), or against the
  median expected price of the ports within `ADVICE.reachDays` 20 sea days. Gap ≥ `eco.FUEL_STEPS` 4 % → « Bon plein
  ici : faites le plein » (10 % → « Très bon plein »), the full-tank button advised; ≤ −4 % → « Cher ici : juste assez
  pour <dest> », the leg button (or the smallest) advised; between: « Prix dans la moyenne ». Reason line: the gap and
  the world fuel trend over `ADVICE.trendDays` 30 days (▲ ▼ beyond `trendStep` 2 %, else ■). Set sail card, with a
  destination: one line under the fuel line, with « Faire le plein » (tagged « conseillé ») when fuel is cheaper here,
  or « le plein fait au départ pour l'étape suffit » when it is dearer. Electric ships get no fuel advice. Rank 3, tick on:
  `act.launch` fills the tank at departure when the gap reaches 4 % (paid in cash; without the cash the ordinary
  auto-refuel takes over; a ship-log line says so).
- **Repairs** (`repairAdvice`; the card sits above the logbook): this yard's cost per point against every yard within reach (`yardQuote`: repair to
  100 % or the yard's cap, wear on the way, the yard price index fading toward normal, days in the yard at the ship's
  fixed cost; with a destination the detour is counted, without one the trip there). The verdict is on this yard's
  price: best within reach → « Le meilleur chantier à portée : réparez ici », within `yardBetter` 10 % → « Bon endroit »
  (100 % advised), else « Mieux ailleurs, si l'état le permet » / « Bien mieux ailleurs » (a small yard is listed as « petit chantier (ni la coque, ni les
  grosses pannes) »), then « Où réparer au mieux »: up to `ADVICE.yards` 3 yards at least 10 % cheaper after the detour, each
  with its size, the money saved (or, in a port without a yard, the cost and days at sea) and « Y aller » (presets the
  destination). Without a yard here the card says « Pas de chantier ici » and lists the yards to go to. Yard price
  trend over a month when it moves. Under a yard warranty: « réparations gratuites, ici ou ailleurs ».
  Rule 1: never sends a ship to a port where it would arrive uninsured (under `SEAWORTHY` 40) or under the inspection
  threshold (55/62) with a defect that immobilises (`arrives`). When the next call (destination, else the cheapest yard)
  fails that, « Réparez ici les avaries cochées avant <port> » in red: `urgent.ids` = the 🏛 defects (serious ones too
  under the council measure), plus what lifts it over 40 % (`idsToReach`), pre-ticked in the logbook, with why
  (« plus assuré » / « immobilisé s'il est inspecté »), then « Le reste, au mieux » with the yards. In a port without a
  yard, a yard reached that way stays listed with « arrivée risquée ».
- Below rank 3, each card ends with a muted line naming the rank-3 power.

A few ship and captain names hide a cosmetic easter egg (Nautilus, Pequod, Nemo, Achab, Flint, Fogg…; no effect on play,
owner's pick 2026-12-05): `ui/eggs.js` and `data/eggs.js`, see 01-architecture. Two exceptions, both the owner's own picks
and the only names allowed to break the rules: a captain named « Hitler » gets the ship seized and sold on arrival in Israel,
with no warning (`seizingFlag`, 2026-12-07); a ship named « Titanic » hits an iceberg and sinks five years after its naming,
the first time it sails through northern iceberg waters (63° N and above, or the North Atlantic from 40° to 63° N between
60° W and 30° W: `ICEBERG`, `icebergWaters`, clock `ship.icebergT` set by `renameShip`, cleared by another name; `icebergSinks`
in `sim/game.js`, human companies only), with no warning, no insurance, the cargo lost, the contract ended without penalty,
the crew safe and the line « À quoi vous attendiez-vous ? » (2026-12-12, « cold waters only »).

Screen (Ship → Équipage tab, owner's pick 2026-11-29): each skill card, the captain's naming card and the named
captain's line show a backlit portrait in a 44 px slot on the left (`crewPic` in `ui/intel.js`, `.crew-pic` in
`style.css`; about 59 px at 2560 × 1440), the name alone in the card title. The portraits are glyphs of the icon font
(`tools/icons/crew.mjs`, intro colours from `tools/icons/dusk.mjs`): a dark silhouette doing the job on a banded sky
disc, one time of day per skill. Skill emoji (`SKILLS[].icon`): 🪖 combat (rifle aimed), 🧹 entretien (deck brush),
🛠 mecanique (kneeling at a valve), 🥷 contrebande (moonlit creep, parcel), 🦺 logistique (signalman under a hanging
container), 💬 negociation (officer, speech bubble), 🧔 briscard (old hand on a bollard with a pipe; also on the
Vieux briscards advice card and the promotion toast); the captain 🧑‍✈️ stands fists on hips. The crew level cards
(Équipage tab, above the skills since the 2026-11-30 review) carry the same portraits (`CREW_LEVELS[].icon`), the crew growing from level to level: 👷 basic (a lone
deckhand with a coiled line), 🔭 advanced (officer with binoculars, deckhand pointing), 🧰 elite (chief engineer
with a spanner between an officer and the captain), 👴 vieux briscards (two bearded old hands at nightfall, pipe and mug). Inline only the sky
colour reads: the skill emoji stay out of running text (🧑‍✈️ still marks the captain's name in the Équipage stat of
the Appareiller tab, as a small dusk badge).

Placing a point (« Former ») plays the sound of that skill (owner's picks 2026-12-29, his files): a gunshot for combat, a
scrubbing brush for entretien, a ratchet wrench for mecanique, a creaking door for contrebande, a crane for logistique, a purring
cat for negociation, a pipe being lit for briscard (match, two puffs, half a second, smoke blown out). `play('skill', id)` in `ui/audio.js`
(`skill-<id>` in `SAMPLES`, files `web/sons/equipage-*.mp3`), called by the button in `ui/panel-ship-crew.js` only: a rival's crew makes
no sound. A second point placed at once cuts the first sound. The point that opens the captain's film (`captainArrives`) leaves
the film its own sound.

Decisions (Équipage tab, under the crew levels; owner's pick 2026-12-14, « the crew handles decisions »): « Ouragan sur
la route » — Me demander / Toujours contourner / Toujours traverser (`ship.hurricane`, `setHurricaneChoice` in
`sim/hurricanes.js`, `hurricaneSetting` in `ui/hurricane.js`). A kept choice is per ship; the crew still asks when
crossing could bring the hull under 22 % or the detour would make a contract late that crossing delivers on time. A
captain at the helm always picks the cheaper option himself ([09](09-sea-risks.md)).

A point earned by a player's crew plays the `crewxp` scene, its crew lined up by level like the crew level portraits
(optional, ☰ → Scènes), and adds a newspaper item, see
[01](01-architecture.md). The point that makes them vieux briscards plays the `helm` scene: the ship gets her captain.

Crew XP is lost if the crew is abandoned to kidnappers or poached by the `crew` attack (−1 point).

### Crews that outlive their ship (`sim/crewmove.js`, owner's pick 2026-12-30)

A ship sold, taken by the bank, sold by the shareholders, sunk or blown up at the quay (`CREW_STAYS`: the game says the crew is safe) leaves her
crew to the company, if they have earned a point beyond what a new crew starts with. Nobody manages anything:

1. `crewNext`: they go aboard at once a ship of the same kind whose crew has learned nothing yet (no point, none placed, no standing order;
   the last one bought first), and keep everything. That crew of beginners leaves.
2. Otherwise they wait, unpaid and with no time limit, in `company.ashore`. The next ship that joins the company takes them (`takeCrew` in `sim/core.js`:
   bought, won at auction, delivered by a yard, Augustin's wreck, a Trident prize; never a ship lent for the summer). `crewFor` picks the crew:
   those of the same kind first, then the most experienced, and only if they are worth more points there than a new crew.

What they keep (`crewOn`): on the same kind of ship (the broker's six kinds, `SHIP_CATEGORIES`), everything. On another kind, `CREW_MOVE.keep` half of
their experience and `CREW_MOVE.level` one level of training less; the points lost come off the least advanced skill, Vieux briscards last. The points of an
IA de bord stay with the ship. The captain's name and the limits he had at the helm come with them; the helm itself is given again by the player.
A crew kidnapped or gone with the ship is lost. Computer players follow the same rule.

On screen: one line in the sell window (`crewAfterSale`) and one in the window of a second-hand ship (`crewOnBuying`), both in `ui/crewnext.js`; a message when
they move without the player having just read it (new build delivered, sinking, bank, shareholders, auction, prize). No list of the pool anywhere, on purpose.
Each line has one button to do otherwise: « Les renvoyer » (« Fire them ») when selling (`sellShip(…, { fire })`: the crew leaves with the ship, at no cost), and
« Les laisser à terre » (« Keep them on the bench ») when buying second-hand (`buyUsedShip(…, { bench })`: a new crew comes aboard, the others wait for the next ship). The line says
what will happen, the button offers the opposite. The two order windows (new ship, cancelled order: `ui/panel-orders.js`) carry the same line for the day of delivery; the choice
is kept on the order (`order.bench`), and `crewAtDelivery` leaves out a crew that a ship delivered earlier will take. A ship that joins without a window (auction, prize) takes a waiting crew by itself.

**The goodbye film** (`goodbye`, `ui/biggoodbye.js`): after a sale by the player where the crew stays (`stays` in the result of `sellShip`), a small film of ten seconds plays
without stopping the game (`sellNow` in `ui/sellship.js`, both sell buttons). None when the crew is fired or has earned no point: they do not stay.

`loseBriscardPoint(ship)`: −1 Vieux briscards rank and XP back one step (to earn again at sea); used when the player
takes control back from the captain at the helm (automation).
Fully trained crews feed the "École de la mer" deed.

## Equipment (`data/equipment.js`, fitted at a yard; Chantier tab; owner's picks 2026-12-13)

Owner's brief: « a few good cards, each for a way of playing », situational is fine. Seven cards, three later inventions.

On the ship panel (owner's pick 2026-12-19, option A): the fitted equipment shows as small brass-framed pictures (`gearMini`
in `ui/gear.js`, 36 px) on a second line under the header buttons, at the right (`gearStrip` in `ui/panel-ship.js`),
armed guards included while they are aboard for a voyage. Hover: name and effect (`short`); click: the Chantier tab (your
ships only; a rival's pictures only have the hover). A ship with no equipment has no line. The ship's name itself
centres the map (`shipTitle`, teal and underlined on hover), in place of the old ◎ button.

| id | Effect | Price | For |
|---|---|---|---|
| citadelle « Protection anti-pirates » 🛡 | armoured citadel + razor wire and water cannons: boarding defence (`wire`, the barbelés' 1.6 in the boarding phase, `defence` 1 on the ship sheet) and a hijack becomes a looting (`citadel`) | 120 k + 1.2 gt | Aden, Guinea |
| atelier « Atelier de bord » 🧯 | breakdowns (`machine`) and leaks (`voie_eau`): damage, condition lost and stop × `fix` 0.5; fires × 0.6, fatal fires × 0.5; fixes one minor engine defect every `DEFECT.atelierDays` 7 days at sea | 1 % of the new price | old ships |
| economiseur | fuel × 0.92 | 3.5 % of the new price | any ship kept long |
| cachettes | parcel detection × 0.55 | 70 k | parcels, smuggling |
| brouilleur (transponder) | embargo fines and coastguard odds × 0.5 (`sanction`), patrol evasion +0.2; always on once fitted | 25 k (stock on caboteur, vieux cargo, polyvalent) | embargo calls, parcels |
| double_coque | spill × 0.4 (tankers, chem, gas only); lifts the old tanker's single-hull check; keeps a tanker welcome in a fragile-coast port closed after a spill ([09](09-sea-risks.md)) | 20 × gt | the old tanker, fragile coasts |
| glace (ice class) | +21 days each end of ice season, escort at 40 % (no fuel malus since the port review); the keel is never damaged in the ice (logbook) | 150 k + 9 gt | Arctic ports, NSR |
| ia « IA de bord » 🖥 | the crew earns XP × `learn` 1.15 (`gearLearn` in `sim/crew.js`, inside `learnRate`; owner's pick 2026-12-14, « 8 and 15 % faster ») and can reach 8 XP points instead of 6 (`steps` 1 050 and 1 320 days, `xpSteps` in `sim/crew.js`); it gives none, they are earned at sea (owner's pick 2026-12-13: « allows 8 points, but does not give them »). XP stops at the ship's last step (`xpCap`), so nothing piles up before it is fitted; once a 7th point is earned it can't be removed (`removeBlock`) | 3 % of the new price | any crew kept long, even at 6 points |
| rotors « Rotors à vent » 🌬 | fuel × 0.9, `virtue` +0.2 per month at sea (booked on arrival, « rotors à vent »); not on ships with wing sails | 5 % of the new price | long ocean legs |
| nanos « Nanomachines » 🔧 | fixes one minor defect every `DEFECT.nanoDays` 30 days while under `SELF_REPAIR.fitted` 80 % (`selfRepairMax` in `sim/tech.js`, `onboardFix` in `sim/defects.js`; ships of 2033 and later do it up to 95 % by themselves and can't take it) | 10 % of the new price | late game, no yard trips |

Gone (owner's picks 2026-12-13): the separate razor wire (merged into the protection, at the citadel's price), the armed
guard team fitted for good (2 600 $ a day for ever, a trap; now hired per voyage, below), modern navigation (« plays no
role », collisions and groundings are rare) and the fire system (folded into the onboard workshop). Old saves: each
removed item is refunded at its price of the day once, with a ship-log line « Retiré du jeu et remboursé » (`retireGear`
in `sim/migrations.js`), the transponder's on/off state and `trackGap` are dropped.

Future equipment (`from` on the item, `gearOpen(state, id)` / `FUTURE_GEAR` in `sim/equipment.js`): an invention fitted
to ships already in service, each on its own day, never in January (the yearly boat show): IA de bord 2029-08-29,
rotors 2032-04-01 (the news line opens « Ce n'est pas un poisson d'avril »), nanomachines 2033-03-01. On that day
`gearArrives` (`sim/game.js`) writes a world news line (`GEAR_NEWS`) and gives each human company a note `newgear`
(`gear`, `text`): `ui/notes-world.js` plays the scene `newGear` with variant `ia` / `rotors` / `nanos` (event-scene thread) when it
exists and world scenes are on, else a toast; « Chantier » opens the Chantier tab of one of your ships in port (a yard
port first). `state.gearOpen` keeps the ones already announced, so a loaded game never replays them.

Armed guards per voyage (`GUARDS` in `sim/piracy.js`, owner's pick 2026-12-13): a tick box on the departure's pirate
line, « 🪖 Gardes armés pour ce voyage », for a route through pirate waters: `GUARDS.day` 5 000 $ a day spent in pirate
zones (`guardQuote`: at the chosen speed), `minDays` 3 at least, paid at departure (crew line « equipage »), + `fight` 4
defence in the fight on board for that voyage only (`voyage.guards`). The box (`ship.guardsNext`, `setGuards`) shows the
chance to repel an ordinary attack without → with them as rising bars. In a port with a yard and no protection, the same
line offers « 🔧 Poser la protection anti-pirates ici » (price, departure + 2 days).

`equipMod(ship, key)` multiplies the `mods` of all installed items. Removal is free (not at sea) and refunds nothing
(equipment is never resold with the ship).

Refit queue (`installEquipment`, `ship.refit`): while a ship is busy with an installation, more items can be added
("Ajouter à la file"): paid at once, fitted one after the other (each starts when the previous ends), and the ship
stops for orders only once, when the last is done (`portHour` clears `ship.refit`). An item still waiting in the queue
can be cancelled and refunded, the later ones move up; removing the item being fitted refunds nothing but cuts its
remaining time. `installBlock` gives the reason when Install is unavailable (at sea, no yard, ship busy with something
else, not enough cash, « Pas encore inventé. » before its date), shown on the button and, for cash, under the card.
The AI never queues (it installs only on an idle ship).

AI (`AI_GEAR` in `sim/ai.js`, `gearUp` before each departure): on a route whose attack odds reach `protectOdds` 3 %, it
fits the protection at a yard when cash > `protectCash` 3 M$, else hires guards for the voyage when the odds reach
`guardOdds` 8 % (virtuous rivals: `AI_VIRTUOUS.guardOdds` 5 %, the Corsaire deed) and cash > `guardCash` 1 M$. Idle at a
yard: cachettes (shadow AI, > `hideCash`), the workshop on ships of `workshopAge` 18 years or more (> `workshopCash`), the
fuel-saving propeller under `ecoAge` 15 years (> `ecoCash`). Never the rest.

On screen: the ship sheet's **Chantier** tab (`yardTab` in `ui/panel-ship-yard.js`, owner's picks 2026-12-13), in port only.
Its label is normal in a port with a yard and greyed (`.tab.off`, with a title) in a port without one, but
it always opens, so a player spots a yard at a glance. The ship header there keeps only the picture (seen from the bow) and the condition and
fuel tiles (no quay pill, informer banner, « À bord » pill or insurance box). Top: the port's plaque (`portPlaque`, as on
the port page) and what its yard does (which parts it repairs by size, its specialty −20 %, price, equipment, survey), the yard's brand plaque
(`yardRibbon`) if it also builds new ships (a button, owner's ask 2026-12-14: it opens the broker's Neuf tab on that
yard, `app.form.yard`; ← comes back to the ship), or, without a yard, the nearest one in days at sea. Then the repairs (the logbook: `repairBlock`) and the five-year survey
(without a yard, only when it is near). « Ce qui le change », on the **Navire** tab (`thisShip`), lists what changes this
ship, one line each (`shipBuffs` in `ui/gear.js`): build options (« offert par le chantier » for a yard's free option),
generation steps, yearly progress, « Construit pour durer »; fitted equipment with Retirer / Annuler and its queue tag;
crew skills that act on the ship (Logisticiens, Entretien, Mécaniciens, Combattants, Contrebande, figures from the real
formulas). « À installer » groups the cards by way of playing (`GEAR_GROUPS`: Pirates, Vieux navires, Économie,
Équipage, Discrétion, Pétroliers, Glaces): each card has its painted scene (`gearPic`, below), its effect in one line (`brief` in `data/equipment.js`, required; the long `blurb` on hover), a « worth on this ship » line (`gearWorth`: payback in years from `WORTH` sea days and the day's
fuel price, on a green flag from 2 steps up, a red one below; or a « pour … » line where money is not the point), install days, price and
Installer (in a port without a yard, the whole list is folded). Cards stay dashed (`.card.lacking`: "not installed").

**Painted scenes** (owner's pick 2026-12-23, « B: Small painted scenes », over the part fitted on the player's own ship): the
ten « À installer » cards and the six build options of a new ship each show a small moving scene with its own light (a
welder in the workshop at night, a customs officer above the hidden parcels, a rock that tears the outer hull while the tank
holds…), the same for every ship; the wind rotors wear the company's colour. `yardPic(id, color)` in `ui/tech.js` shows
`web/img/options/<id>.webp`, a 2 s loop, or `<id>-fixe.webp` with animations off; ice class has one scene for both lists. The
scenes are code: `tools/yard-pictures/scenes.js`, drawn with the painter of the living pictures, then
`node tools/yard-pictures/build.mjs [ids]` writes the files (104 × 66 pixels plus the brass frame, shown at 2 screen pixels each at
2560 × 1440). **A new piece of equipment or build option needs its scene there.** The same tool paints the still pictures of a port's page
and of the « Ports » page's filters (`node tools/yard-pictures/build.mjs --ports [image]`, `web/img/ports/`, [01](01-architecture.md)). The small pictures in the ship's header
(`gearMini`) stay the brass drawings of `web/img/equipement/`: the scenes can't be read at 36 px.

### The ship sheet's tabs (owner's pick 2026-12-22, « Do all 17 lines »)

In port, waiting for orders: Contrats, Négoce, Entrepôt (docked at your own warehouse, [06](06-trade-tenders-finance.md)), Chantier, Appareiller, Équipage, **Navire**; busy: En cours, Programmer le
départ, Chantier, Équipage, Navire; on orders: Ordres, Chantier, Équipage, Navire; at sea: Voyage, Équipage, Navire; laid up:
Désarmé, Équipage, Navire. The Escale tab is gone: fuel is behind the fuel tile, repairs on Chantier and behind the condition
tile, laying up and selling on Navire.

- **Voyage** (`voyageTab` in `ui/panel-ship-sail.js`; owner, 2027-01-01): only what the head of the sheet doesn't say. Her on her
  route, drawn as in the Fleet list (`routeLine` in `ui/fleetrow.js`), with the day she left and the miles to go; weather, position; what
  defects cost on this trip; a trade cargo's price today; « Retard probable » with the daily penalty when she will be late; canal and
  hurricane lines; then her speed on the same strip as in port (`speedRow` in `ui/panel-ship-kit.js`; down to 6 knots at sea), with the
  fuel to finish under it, which follows the strip (« insuffisant ! » in red; a share of the battery on an electric ship). Arrival,
  « deliver by », cargo and tank are in the head, on every tab. No virtue figure is promised at sea: the hover only says under which speed it starts.
- **Navire** (`shipPage` in `ui/panel-ship-yard.js`, tab id `journal`): its year, its sheet (`shipDetails`, figures folded), its
  earnings since bought, what makes it different (`thisShip`: equipment is removed here, in port), « Désarmer ou vendre »
  (`layUpOrSell`: greyed with the reason at sea, laden or busy), the log folded. Laying up jumps to the Désarmé tab.
- **Équipage** (owner's picks 2026-12-29): the captain on top in one line, then the crew levels, the hurricane decision, the specialties. Each
  specialty is one line: what the next point gives and, always written, what level 3 brings (« Level 3 is giving a big advantage for all. it should be
  written in the one line »; `SKILLS[].each` / `at`, `rankGives` in `sim/crew.js`, bars that say which level); smugglers have no level 3 bonus.
  The seven specialties show only when there is a point to place (`crew.pointsFree`); otherwise the ones the crew
  has, the next point's date, and the list folded.
  A point to place shows on **every other tab** as a small gold chip on the row under the picture, « 1 point d'équipage » (a full-width strip until
  2026-12-29: « Crew point to attribute doesnt need to take a full line »), that opens this tab (`crewDue` in `ui/panel-ship-head.js`; owner's ask 2026-12-25: « we need a reminder on the boat screen, so players dont
  forget to give them. (its only a dot now) »).
- **Appareiller**: the list opens on the ports worth a look (`DEST_SHORT`: the chosen city, a prospecting lead, a dark delivery,
  the 8 nearest with a contract this ship can take, the 5 nearest that buy the cargo on board, the 5 nearest); « Tous les
  ports » and the search show the rest.
  A redraw never moves what the player looks at (`panelPlace` in `main.js`, fixed 2026-12-29: letting go of the speed strip sent
  the long list back to its top): a list that scrolls in its own box carries `data-scroll` and keeps its place, and the strip of
  the chosen city's card carries `data-hold` and stays at the same height on screen, even when the new speed reorders the rows.
- **For sale** (used and new): one line gives today's freight rate for the ship's holds, with its trend past ±2 % over a month
  (`freightLine` in `ui/panel-markets.js`), all its holds on hover.
- **Flotte → Gains et revente** (`ui/shipresults.js`) replaces both Office → By ship and the broker's Vendre tab: each ship's
  earnings, its resale price, a sort by it, and the sell button in the detail. The fleet's profit per day (`fleetPerDay`, also
  under the title of My fleet) adds up the ships followed for `MIN_DAYS` (15) days at least: the first days of a new ship, one
  fuel bill or one freight over two or three days, would swing it by hundreds of thousands of dollars.

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Ship readability (owner's design): broker cards and ship sheets (Navire tab; the shared header keeps only picture, condition, fuel and one-liners, owner's call) list pros and cons as scales, never figures
  (`SHIP_ROLES` in `ui/shiproles.js`), so new players stop picking the biggest radar star (the radar's capacity,
  economy and range axes all grow with size). The ship's discretion at customs is shown as a 5-step scale with its
  sources on every parcel and dark-job offer; every graded scale uses one rising-bars icon (`ui/grade.js`, owner's call). Ship cranes (`gear`) load at medium-port speed in small ports, the
  1970s tanker is single-hulled (owner's call: no refusal, but a 49 % check at each strict-port call, fine (doubled in
  the three cleanest: Valdez, Le Havre, Yokohama) and trust loss like a detention, `HULL_CHECK` in `incidents.js`, until a reinforced hull is fitted), and the small general cargo
  ships come with the transponder (always on once fitted, owner's pick 2026-12-13: no switch, no gap in the track). Owner's call: no built-in hiding places (players can
  commit further by fitting them). To check in the final pass: `BALLAST_HOLD` pays the empty-return premium on every
  oil, gas and fruit contract, even when the ship chains loaded legs (refined products: 22 exporters, 29 importers).
- Crews that outlive their ship (owner's pick 2026-12-30, thought of « since we introduced skill points »; what held him back: « i didn't want to add complexity to
  the already management intensive game. this needs to be almost seamless »). « The crew pool is fine, i just mean that it needs to be fully automated »: no player should
  wonder « where's my crew pool? where are those guys that were good with this? ». « a caboteur crew cannot just be top level on a panamax tanker »: half their experience on
  another kind of ship. The half and the level of training lost are the thread's numbers, shown to him, not balance-tested.
  Then, on seeing the two windows: « I would just leave an option to fire them on the first, and keep them on the bench on the second. » Offered the same button for a ship ordered from a yard: « works for me ».
- The goodbye film (same day): two stills shown on the old coaster sold in New York, he picked « 1. Folding the flag » over « Her bell » (her captain keeps the ship's
  bell and rings it once), then approved the moving film. It must read as a goodbye, not a loss: the ship leaves, the crew stays, nobody sits on a kit bag (that is the bank's
  seizure) and nobody smiles without a reason.
- The sell window (same day) shows the ship a last time, since when she was in the fleet, her voyages and what she brought in; before, it was the price and two buttons.
- The Fleet list (owner's pick 2026-12-29, « Voyages »; a player had found the panel « a bit bland »): ships on their route, next
  arrivals first, tank and hull bar kept, profit per day of each ship and of the fleet. Turned down on the same card: « Name boards »
  (two large cards a row, the name on a board in the hull's colour). The ships stay bare, without sea or sky behind them (2026-12-24).
- The Voyage tab and the Navire tab (design review of 2027-01-01, points 2 and 4: « agreed »): one look and one place for each fact. The
  Fleet list's drawing and the speed strip, both his picks, replace a plain bar and a plain slider; arrival, deadline, cargo and fuel were
  each written twice, the ship's profit too, and « loaded for 64 % of its miles » stood above « Laden 50 % », which counted hours in port.
- Ship prices (owner's ask 2026-12-29, « tell us if ship pricing is currently making sense »): old tanker 35 → 20 M$, LPG carrier
  58 → 45 M$, every other price kept, and the ULCC's card says why it costs less than the smaller VLCC. Prices follow what a
  ship earns in the game, not what she costs in the real world (his decision of 2026-12-05). Not balance-tested.
- Side view to bow view (owner's pick 2026-12-21): the Chantier tab opened slowly because the bow picture
  froze the page while it was drawn; it is now drawn in the background and a harbour mist hides the wait (picked over a
  plain dither sweep and a PowerPoint-style morph, « it feels more that it's being compressed like a sheet of paper »),
  slow on purpose (« apply the mist slowly and uncover it at a slower pace »).
- Chantier picture and transition (owner's ask 2026-12-23, « Now that we improved the image of the ships, we also need to work on
  the picture and the transition for the ships image in Chantier »): picked « Into the dry dock », told that it replaces the bow
  view and the mist on that tab. Same day, « let's rework the images of the ships options »: picked « Small painted scenes »,
  then « Cards with large pictures » in the order window. After seeing them: whoever is at work in a scene must be seen doing it,
  close to the part (« we cannot see the guy actually painting. and the other one is quite far from the propeller »), and the
  onboard AI looks like its film (`ui/biggear.js`: the screen with a face, its arm on the wheel, the old captain asleep), « less skynetty ». Its face
  is calm and kind, neither beaming nor blank: « it doesnt need to be that happy about everything », « nice, not disney level nice ».
- Defects logbook (owner's picks 2026-12-19, « Carnet d'avaries » doc): stacked issues per part rather than % bars
  (« a list of different issues that stack up on each category »); each defect has its own effect and, where it fits,
  its own incident; the condition stays one number (100 − 3 per minor, 6 per serious, a minor turns serious after 6
  months); inspectors immobilise (the word picked over « saisie », which means a ship taken and sold) only for a 🏛
  defect, or a serious one under the council's inspection measure; smaller yards fix only some parts (small: deck + minor
  engine; medium: + all engine + minor hull, and patch a serious hull defect at half price; large: all); gear shows as a
  benefit under the part it helps; the logbook pops up from the condition tile, the pump from the fuel tile. Not
  balance-tested yet.
- Crew and the logbook (owner's pick 2026-12-19, « build as proposed, but a slight nerf on the speed bonus of
  mecanicien seems fair »): each crew looks after its part. Spécialistes de l'entretien: hull and deck wear −6 % per rank,
  and at rank 3 they fix a light deck defect themselves (« slower than a port, but for free »). Mécaniciens experts:
  engine wear −6 % per rank, speed +1.25 % per rank (was 1.5 %; « 1.25? from 1.5 to 1 is a 30% nerf »), and they never fix anything.
- Combattants at rank 2 (owner's pick 2026-12-21, « Lookouts: +2 at the approach »): armed lookouts add 2 to the approach
  phase on every voyage, on top of the protection and hired guards, so the level never goes to waste. They replace the
  razor wire the crew used to put up, which pointed to an item gone since v0.043 and added nothing once the protection
  was fitted. Levels 1 (+0.6 per level) and 3 (insurers' bonus) unchanged. Not balance-tested.
- New ports teach the crew (owner's pick 2026-12-22, « Yes, 5 days, once per company »): a player had assumed that
  getting into a new port gave the crew experience. Turned down on the same card: 10 days, each crew's own first visits
  (never ends, starts again with every ship bought and feeds « École de la mer »), and no bonus. Estimated from the eight
  recorded v0.061 leaders' games, not measured in new ones: +17 % crew learning in year one, 4 % in year two, 1 % in year
  three. Not balance-tested.
- Ship variety (owner's pick 2026-12-23, « Both, colours first »; asked « should we introduce more designs to give variations of
  same ship classes? »): ships built from 2028 keep their model's hull colour, then the coaster, the old cargo ship and the
  multi-purpose ship get four looks each (they were 387 of the 439 ships in 27 recorded games, and 305 ships had a twin in their
  own fleet). Rules for a new look: same dimensions, livery, price and figures; cranes or derricks stay on a model with `gear`; it does not
  borrow what already means something (X-bow, sails, foils, rust); one ship, one look in every view. On the map only a moved bridge shows.
- Yard colours (owner's pick 2026-12-24 on samples, « Yard colours », after « have we thought about the fact that choosing a new ship we
  could choose it's colors, or that some manufacturers could have specific ones? »). Turned down on the same card: a colour chart (hull,
  stripe and bottom chosen freely, the same at every yard). His pick of 23 December stands beside it: a ship nobody painted, and every
  rival's, keeps its model's hull colour. Left out of the drawings on purpose: a diagonal stripe on a white hull (coast guard), waves
  (legend), gold trim (reputation), plain grey (navy), flags, rust orange, violet and gold.
- Looks by age (owner's pick 2026-12-24, « By age »: an older and a newer drawing for each model that had only one). Turned down: looks
  by trade (gantries, a helideck, one cover over the gas tanks), where a player could look for an effect that isn't there. Same rules for a new look as the ship variety above.
- The refrigerated ship's cranes work (owner's ask 2026-12-23, « please correct the mistmatch as well »): `gear: true`. It changes four of the
  41 ports it serves (Abidjan, Mombasa, Tema, Auckland): 40 h instead of 56 h for 12 000 t. Not balance-tested.
