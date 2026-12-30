# 03 · Home ports, flags and perks

Files: `web/js/sim/home.js` (`HOME`, `START_PORT`, perk functions),
`game.newGame`, `ui/homebonus.js` (perk label/box, chip colours `.home-tag.pk-*` in `style.css`), `ui/screens.js`
(picker), Office → Compagnie chip (`KIND_CHIP` in `ui/panel-office.js`).

**Picker** (`choosePorts` in `ui/screens.js`, owner's pick 2026-11-30, for a first game): the five starter ports
(`STARTER_PORTS` in `data/ports.js`: Rotterdam, Singapore, Le Havre, Piraeus, Hamburg) open on top, then every port in a
folded list, continents → regions → ports (`PORT_REGIONS`, each port once; a one-region continent lists its ports
directly), opened by click, with one "Tout déplier / Tout replier" button (owner's ask). The flag shows as three grade scales (more bars = better: low running costs from tax and
crew wages, cheap loans, starting reputation), exact figures on hover; terminals are chips.

**Every port has exactly one perk** (port review, owner's rules 2026-11-30): a perk hints at a strategy, gives the home
port some flavour and balances the map (ports weak on paper get the big version). One perk per port, nothing stacks,
home company only: a perk follows the head office (`isHome(company, port)`, `perkHome(company, kind)`, `perkHomes`).
**One exception: a harbour won at the Seven Seas Trident** (`company.harbours`, Petruța's prize, [19](19-trident.md)) gives the winner
that port's perk too, for good, beside the head office's. Two ports of the same kind do not add up: what works everywhere (financial hub,
seafaring nation, tender insider, winter port) takes the stronger version of the two (`perkTwice` tells the player when a harbour would add
nothing); what works at the port itself works at both. The drawbacks stay with the head office (embargo penalty, dear bank, shadow
lender, seasonal start), so do the warehouse, the flag and its tax. If the port is also a rival's head office, both have its perk.
In a summer of *Strange partners*, each partner has the other's perk too until 31 August (`company.guests`, `perkHomes`), by the same rule.

## Home port = flag

The home port fixes `company.flag` → tax, wages, subsidy, starting virtue, bank rate,
embargo stance (see [02](02-ports-and-flags.md)). It also places the starting ships and the three
starter contracts (`startPort(home)`, destinations within one leg of the starting model:
`economy.serviceRangeNm`), and is drawn as a ring on the map (house pin for yours; a harbour won at the Trident has its company's ring and a trident
pin, on everybody's map).

**The home port is chosen once, for the whole game** (owner, 2026-12-22: « Let's remove moving home port then. I think
this option doesnt add anything »): there is no move to pay for. The only change left is forced: a financial hub that
buys a company of an embargoed country is expelled to that company's port ([14](14-rivalry-takeovers.md); trust and
virtue move 30 % toward the new flag's base, `rating×0.5+25`, and the warehouse is closed). An embargoed home port can
be chosen at the start; the AI cannot pick a seasonal home.

## Perk resolution

`portKind(port)` checks in this order (first match wins):
1. `'ombre'` — embargoed flag **and** in `SHADY_PORTS` → bandar_abbas, puerto_la_cruz, novorossiysk, nampo
2. `'place'` — `HOME.hubs` → rotterdam, dubai, singapour, shanghai, new_york, houston, los_angeles, hong_kong (the 8 size-5 ports)
3. `'choix'` — keys of `HOME.grade` (grade-A goods, 10 ports)
4. `'hiver'` — `HOME.winter` → murmansk, valdez, ust_luga, sabetta, prudhoe_bay, nome, churchill
5. `'famille'` — `HOME.family` → buenos_aires, luanda, lagos, cartagena, veracruz, arzew, durban, richards_bay
6. `'mafia'` — `HOME.mafia` → es_sider, manille, tema, chittagong, djibouti, abidjan, karachi, colon, alexandrie, marseille
7. `'marins'` — `HOME.sea` → vladivostok, jakarta, constanta, piree, mumbai
8. `'oreille'` — `HOME.tender` → algesiras, port_klang, genes, djeddah, hambourg
9. `'chantier'` — `HOME.yard` → ras_laffan, haifa, yokohama, busan, gdansk
10. `'verte'` — `HOME.green` → auckland, vancouver, sydney, mombasa

(4 + 8 + 10 + 7 + 8 + 10 + 5 + 5 + 5 + 4 = 66.) Owner's pick 2026-12-18 (the leader Amani Kamau, then named Akinyi Odhiambo, an ex park
warden, is based there): Mombasa left the Mafia for the green cities and Djibouti left « family first » for the Mafia
(strong version); Mombasa's gang stays in its city. A saved game based in either port gets the new perk on load. Kinds 6 to 10 come from `KIND_LISTS`.

**Big version** (`HOME.big`, `bigPerk(port)`, `perkVal([standard, big], port)`): the weakest ports on paper (flag, port
size, trade, location) get the stronger value of their perk: auckland, port_hedland, valparaiso, vladivostok,
vancouver, tubarao, es_sider, sydney, manille, tema, chittagong, mombasa (the 12 weakest of the 36 new ones), djibouti
(since it took the Mafia, 2026-12-18) and
prudhoe_bay, nome, valdez, sabetta, churchill (the 5 weakest winter ports).

`homeKind(port)` = `portKind` unless `HOME.off` (test switch; AI leanings still follow `portKind`).
Overlaps resolved by order: murmansk/ust_luga/sabetta are winter and vladivostok a seafaring nation even though they are embargoed gang ports since the shadow network (2026-12-09): `portKind` gives "ombre" only to an embargoed shady port with no other perk, so the shadow homes stay Bandar Abbas, Puerto La Cruz, Novorossiysk and Nampo.
Hamburg and Gdańsk left the winter ports in the port review (owner's call: they did not fit): Hamburg is a tender
insider, Gdańsk a national yard.

### 1. Shadow port (`ombre`) — toward the shadow-fleet victory

| Effect | Where |
|---|---|
| The home gang starts at ★2 (`MAFIA.home`): contacts open from day one, half the wait (`MAFIA.contacts.homeK`); at ★3 its private board adds a job every `DARK.homeCooldown` (7) days | `mafia.starAt`, `mafia.contactsDays`, `dark.refreshBoard` |
| Home customs × `HOME.customs` (0.3) for parcels and dark cargo | `shady.detectionChance` |
| A dark job taken at home and delivered late: no grudge (leaving a job is free everywhere) | `dark.lateGrudge` |
| Up to `HOME.parcels` (3) parcel offers at home (2 elsewhere) | `shady.refreshOffers` |
| Shadow lender available (all embargoed home ports, not only shadow) | see below |
| AI with this home gets the `ombre` leaning | `game.newGame` |

Handicaps kept: low starting virtue (ratings 5–25), expensive bank, trading at home taints ships.

### 2. Financial hub (`place`) — toward "Seul maître à bord"

- `takeoverDiscount(buyer)` = `HOME.takeoverMax (0.25) × clamp((trust − 50)/50, 0, 1)` off any
  takeover price (0 % at trust 50, 25 % at 100), never below the target's net worth. Applied in `takeover.takeoverPrice`.
- **Embargo rule** (`embargoPenalty`): a hub company buying a company based in an embargoed country
  pays a fine `max(5 M$, 50 % of price)` (`HOME.embargoFine*`), loses `HOME.embargoVirtue` (10)
  virtue, and is **expelled**: its head office and flag move to the bought company's port (trust/
  virtue blend 30 % toward the new flag). Warned in the confirmation and rival card. Non-hub buyers
  buy normally. A conqueror AI does it only for its very last clean rival (`aiTakeover`).
- AI with this home gets the `conquerant` leaning.

### 3. Winter port (`hiver`)

- `winterKit(company, ship)`: every ship bought (used or new build) gets the `glace` (ice class)
  equipment for free (`buyUsedShip`, `deliverOrder`). Ice class has no fuel malus any more (owner's call, for
  everyone).
- **Arctic premium** (`winterPayK(company, c)`, `HOME.winterPay` [0.3, 0.5]): a contract from or to any winter port
  pays the home company +30 % (+50 % in the big version: prudhoe_bay, nome, valdez, sabetta, churchill). Applied at
  signing in `acceptContract` (`c.pay`, `c.winterK`) and in every estimate (ship sheet, `intel.js`, standing orders,
  AI). It does not stack with the ×`ICE.iceContract` end-of-season premium of an ice contract: the higher wins.
  Shown on the contract card ("❄ port d'hiver +N %").
- Seasonal home ports (sabetta, prudhoe_bay, nome, churchill), frozen at the January start, put the
  first ships and contracts at `START_PORT`: sabetta→murmansk, prudhoe_bay→valdez, nome→valdez,
  churchill→new_york. The AI never starts there.

### 4. Family first (`famille`) — flags that lost on every axis

- `familyContract(state, ctx, rng, ship, reach)`: whenever a home company's ship is free at home with empty
  holds (on arrival, after any busy task, and daily right after `homeDaily`; all three through `offerFamily` in
  `game.js`), a contract fitting that ship is generated and reserved for `HOME.familyDays` (5) days, `minRep 0`.
  Only one open at a time per fit. Its destination is one the ship reaches in one leg at service speed (`reach` =
  `actions.legInReach`, passed in by `game.js` so `home.js` does not import `actions.js`).
- `familyBlocked(state, company, port)`: the **biggest competitor by net worth** (recomputed daily
  into `state.familyRival[homeCompanyId]`) gets no contract (`checkContract`) and cannot prospect
  there or receive leads there (`prospect.js`). Shown on its screens.
- `familyDiscount`: goods bought at home cost 5 % less (`quoteBuy`).

### 5. Grade-A goods (`choix`) — toward trading

- `gradeBonus(company, port, good)`: a flagship good of the home port (`HOME.grade[port]`), bought there by the home
  company, sells for +10 % (+15 % big) anywhere, on the market and to city tenders. Carried on the cargo
  (`cargo.grade`, set in `buyCargo`; a top-up keeps it only if the cargo already had it) and counted in `quoteSale`,
  `quoteSellAt` and the outlet estimates (`intel.bestSources/bestOutlets`). Tag "<icon> premier choix +N %" on the buy
  card and the cargo card.

### 6. La Mafia (`mafia`) — toward embargo trade

- `mafiaPapers(company, port)`: rewritten papers ([11](11-grey-black-trade.md), `shady.papersQuote`) bought at home are
  never traced (`papers.home`, `papersRisk` returns null), at full price, or half price in the big version
  (`HOME.mafiaPapers` [1, 0.5]). Every other papers rule stays (a new embargo trade drops them). The French name is
  always « la Mafia » (English: the underworld).

### 7. Seafaring nation (`marins`)

- `seaLearnK(company)`: crews learn `HOME.seaLearn` [+25 %, +50 % big] faster at sea (`crew.learnRate(ship, k)`,
  `gainXp(ship, hours, k)` from `game.sailHour`), so specialities and standing orders come sooner. Shown on the crew
  tab. Chip icon 👨: the old smooth captain face (white cap, beard), its own glyph (`capitaine_face` in
  `tools/icons/more.mjs`); the crew cards keep the backlit 🧑 captain.

### 8. Tender insider (`oreille`)

- `tenderLead(company)`: `HOME.tenderDays` [3, 5] days. Every tender gets a public date `t.pub = t0 + the largest lead`;
  before it, only companies whose lead covers the gap see it (`tenderSeen(state, t, company)`, private note
  "L'oreille des villes, avant tout le monde…", card tag "📣 avant tout le monde, public le …"); the news and
  everyone else's note come at `pub` (`announceTender`, `t.announced`). Rivals' commitment notes also wait for `pub`.
  Hidden tenders are skipped by `tenderAt`/`tenderShare` for companies that cannot see them (no tender price when
  selling into one you could not know about).

### 9. National yard (`chantier`)

- `nationalYard(company)` → `actions.yardsFor(company)` adds the home port to `YARDS` (a yard opens there at list
  price, `HOME.yardNew`, if there was none), delivered `HOME.yardSooner` [25 %, 40 % big] sooner, with a
  `HOME.yardWarranty` (730-day) warranty instead of `WARRANTY_DAYS` (order fields `yardK`, `warranty`). Default yard
  in the New tab (`homeYard`), 🏗 chip there; the AI orders at home too.

### 10. Green city (`verte`) — toward "La plus respectée"

- Tax cut by virtue (owner's pick 2026-12-09, to help the virtuous player without touching the rest): `greenTaxCut`
  = 0 at virtue `HOME.greenTax.from` (60), rising in a straight line to `HOME.greenTax.cut` (30 %) at 100 (NZ 16.8 %,
  CA 15.6 %, AU 18 % → about 13–15 % at virtue 80, 11–12.6 % at 100; 60 % was measured first and made reputation win
  35 of 64 tournament games, owner's pick 30 %). Shown on the perk card, the tag's tooltip and
  Office → Reputation (« Votre pavillon et votre port d'attache ») (« ville verte : N % de moins grâce à votre vertu »).
- `greenVirtueK(company, c)`: a useful-goods contract (`USEFUL_GOODS`) from or to the home port, delivered on time,
  earns `HOME.greenVirtue` [×2, ×3 big] the usual virtue (`deliverContract`). Tag "🌿 vertu × N" on the contract card.
- Electric lead (owner's pick 2026-12-01, "give them benefits towards electric boats"): `electricLead(company)` =
  `HOME.greenElectric` (2 years). The electric build option opens 2 years early (2030, ships over 60 000 t from 2033:
  `optionOpen(id, type, gen, lead)`), and the battery is that many years ahead (a 2030 ship holds 6 days of sea like
  a 2032 one; a 2032 ship 12). The lead is fixed on the order and the ship (`elecAhead`, `rangeDays`), so a later
  forced move or a sale keeps the battery. Shown on the perk card, the tag's tooltip and a 🌿 hint in Neuf; the AI's
  renewal reads it too (a virtuous AI goes electric at 12 days of battery, so in 2032 instead of 2034). Electric
  ships earn virtue at sea and count double in the recent-fleet trust bonus ([07](07-ships-crew-equipment.md)).
- AI leanings also follow these two perks (`game.newGame`): green city → `vertueux`, national yard → `batisseur`.

## Shadow lender (embargoed home countries)

Files: `SHADOW_LENDER` in `core.js` (`rate 0.1, star 0.01, from 1, quota 2, days 180`; `shadowRate`, `shadowStar`), `setLender`, `lenderParcel`,
`homeDaily` in `home.js`; UI: Office → Money (`panel-office.js`), alert in `alerts.js`.

- Opt-in (`setLender(state, company, on)`), only if the home port's flag is embargoed. The country's
  bank stays as the default (expensive `FLAGS.rate`).
- While "good", the shadow rate replaces the bank's: 10 % at ✮1 down to 7 % at ✮4 with the gang of the home city (a shadow
  home starts at ✮2: 9 %), no trust term, no blacklist surcharge (`shadowRate`, [12](12-finance-bank.md)). Each delivered discreet parcel counts (`lenderParcel`, called from
  `contrabandOnArrival`). Every 180 days, if fewer than 2 parcels were delivered, the rate reverts to
  the flag rate until the quota is caught up; the counter resets at each due date.
- Alert 45 days ahead (important notifications). The `ombre` AI opts in automatically.
- Leaving an embargoed home removes the lender.

Note: vladivostok is embargoed but not shady, so it keeps the embargo handicaps and the shadow lender, with the
seafaring perk (big version).

## Interactions to keep in mind

- AI leaning assignment follows `portKind` even when `HOME.off`.
- The financial-hub discount reads **trust**, so reputation strategy and domination strategy overlap.
- A family-first company's biggest rival can change daily; the block follows it.

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- A harbour won at the Seven Seas Trident brings its home bonus (2026-12-26): the one exception to « nothing stacks » below. The rivals' dues
  alone bring at most about 0.5 M$ a year (read in recorded games), little beside the other hosts' prizes. Not balance-tested.
- Home port bonuses (owner's design, to help the least played victories; `HOME` in `web/js/sim/home.js`): a shadow port
  (smugglers' port of an embargoed country: Bandar Abbas, Puerto La Cruz, Novorossiysk, Nampo) starts at ✮2 with its gang
  (contacts from day one; at ✮3 its private board adds a job every week), home customs × 0.3, a late dark job at home without grudge, and up to 3 parcels on offer; a financial hub
  (the 8 size-5 ports) cuts takeover prices by 0 % at trust 50 up to 25 % at trust 100. Shown on the home-port picker,
  Office → Reputation (« Votre pavillon et votre port d'attache »); AI leanings follow the home port (shadow port → shadow AI, hub → conqueror, green city → virtuous, national yard → builder).
  A winter port (Murmansk, Valdez, Ust-Luga and the four seasonal ports, pickable as home) fits a free ice-class hull
  (no fuel malus, owner's call) on every ship bought (`winterKit`) and is paid +30 % on contracts from or to any winter
  port, +50 % in the five weakest (`winterPayK`, `HOME.winterPay`, not stacked with the end-of-season ice premium); a
  seasonal home port, frozen at the January start, puts the first ships and contracts in the nearest open port
  (`START_PORT`), and the AI never starts there.
  Port review (owner's rules 2026-11-30, mechanics doc 03): every port has exactly one perk, home company only (it
  follows the head office), nothing stacks; the 36 ports that had none got grade-A goods (`HOME.grade`, resale bonus
  carried on `cargo.grade`), la Mafia (papers rewritten at home never traced; always « la Mafia », never « le milieu »),
  seafaring nation (crews learn faster; chip icon 👨 = the old captain face), tender insider (tenders seen days before
  the public date `t.pub`), national yard (`yardsFor`: order at home, sooner, two-year warranty; Gdańsk) and green city
  (useful goods from or to home earn more virtue; electric ships two years ahead, option and battery, owner's pick
  2026-12-01: `HOME.greenElectric`, `electricLead`; profit tax cut by virtue, 0 at 60 up to 30 % at 100 (60 % measured: reputation won 35 of 64), owner's pick
  2026-12-09: `HOME.greenTax`, `taxRate`). Hamburg is a tender insider. The weakest ports on paper get the big
  version (`HOME.big`, `perkVal`). Knobs: `HOME` in `home.js`.
  Owner's rules (round 2): a company based in a financial hub that buys a company based in an embargoed country pays a
  fine (half the price, at least 5 M$, `HOME.embargoFine*`) and is expelled: its head office moves to the bought
  company's port (warned on the rival card and in the confirmation; a conqueror AI does it only for its very last clean rival); other buyers buy normally. Embargoed countries keep their dear bank, but a shadow lender is an opt-in
  alternative (Office → Money): `SHADOW_LENDER` rate (10 % at ✮1 down to 7 % at ✮4 with the home city's gang, no trust term) while 2 discreet parcels are delivered every 6 months,
  else the bank rate until the quota is caught up (alert 45 days ahead; the shadow AI opts in). "Family first" ports
  (Buenos Aires, Luanda, Lagos, Cartagena, Veracruz, Arzew, Durban, Richards Bay: the flags that lost on every
  axis) always hold a reserved contract fitting the home company's free ship (`familyContract`, made as soon as the ship
  is free there), never offer anything to its biggest competitor by net worth (no contract, no prospecting, shown on
  its screens), and sell goods 5 % cheaper to the home company.
  Map: a ring in each company's colour around its home port, and a house pin over yours.
