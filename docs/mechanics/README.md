# Port d'Attache — mechanics reference (read this first)

This folder maps every game mechanic in the code, what drives it, and what it touches.
It exists so that a new task can start here instead of re-reading 30 simulation modules.

- **Code language**: identifiers, comments and in-game text are French. These docs are in English
  and quote the French identifiers exactly (`changeTrust`, `HOME.family`, `'détention'`…).
- **Source of truth**: the code. Every section names its file(s); constants are quoted as of the
  commit that last touched these docs. When you change a mechanic, update the matching file here
  (a balance lesson goes in `docs/balance/lessons.md`, an owner's pick in the « Owner's design notes » at the end of the
  system's file; the root `CLAUDE.md` keeps only the rules every task needs).
- **Design rules** (owner's, in `CLAUDE.md`): no hidden crucial risk (rule 1), no forced chores
  (rule 2), no dominant strategy (rule 3), choices not traps (rule 4). Don't balance while building.

## Files

| # | File | Covers | Main code |
|---|---|---|---|
| 01 | [architecture.md](01-architecture.md) | Folder layout, game loop order (hour / day / month), state shape, `ctx`, RNG, saves, notes to the UI, UI and i18n map, tests and tools | `sim/game.js`, `sim/context.js`, `sim/util.js`, `main.js`, `ui/*` |
| 02 | [ports-and-flags.md](02-ports-and-flags.md) | The 66 ports and 51 flags: fields, tables, lists (embargoed, enforcing, shady, strict, image, seasonal); Grands travaux (ports that grow during a game) | `data/ports.js`, `data/sanctions.js`, `data/works.js`, `sim/works.js` |
| 03 | [home-ports.md](03-home-ports.md) | Home port = flag; one perk per port (shadow, financial hub, winter with Arctic premium, family first, grade-A goods, la Mafia, seafaring nation, tender insider, national yard, green city; big version for the weakest), shadow lender, embargo takeover fine, start ports | `sim/home.js` |
| 04 | [economy-market.md](04-economy-market.md) | Goods, world prices, local prices and stocks, freight cycle, fuel, repairs, ship values, running costs, handling | `sim/economy.js`, `data/goods.js` |
| 05 | [contracts-clients-payments.md](05-contracts-clients-payments.md) | Contract generation and pay formula, golden deals, reservations, shippers (reliability, loyalty, grudges, image), payment resolution and disputes, prospecting | `economy.makeContract`, `sim/clients.js`, `sim/payments.js`, `sim/prospect.js` |
| 06 | [trade-tenders-finance.md](06-trade-tenders-finance.md) | Buying and selling cargo (quantity slider), city tenders (reasons, thanks), bargain and dubious lots, what follows an opportunity answered or not (second call, closed activity, next chapter), the open-opportunity cap, cargo loans, the home-port warehouse, legacy price floors, intel estimates (best deal, sources, outlets) | `actions.buyCargo/sellCargo`, `sim/trade.js`, `sim/sequels.js`, `data/sequels.js`, `sim/intel.js`, `sim/depot.js` |
| 07 | [ships-crew-equipment.md](07-ships-crew-equipment.md) | 22 ship models, used market, ship auction, new builds and yards (specialties, cancelled orders), technology race (generations, build options, warranty, electric ships, future goods and contracts, trust bonuses), yard surveys every 5 years and the end-of-life refit (certificate of convenience), sale, lay-up, the defects logbook (condition, repairs by yard size), crew levels and XP skills (with the fuel and repair advice), equipment and the Chantier tab (guards per voyage, future equipment) | `data/ships.js`, `data/names.js`, `sim/auction.js`, `sim/yarddeal.js`, `sim/survey.js`, `sim/crew.js`, `sim/advice.js`, `sim/equipment.js`, `data/equipment.js`, `ui/gear.js`, `data/tech.js`, `sim/tech.js`, `data/defects.js`, `sim/defects.js`, `ui/logbook.js`, `ui/pump.js` |
| 08 | [voyages-routing-ice.md](08-voyages-routing-ice.md) | Planning a voyage, routing and distance tables, canals, the hourly sailing step, arrival sequence, seasonal ice and the Northern Sea Route, standing orders (regular line, captain at the helm) | `actions.planVoyage`, `sim/routing.js`, `sim/ice.js`, `game.sailHour/arrive`, `sim/orders.js` |
| 09 | [sea-risks.md](09-sea-risks.md) | Incidents, sinking, wear, port-state inspections and detention, insurance, pollution, coral reefs (go around, spill, replant), piracy, coastguard patrols, storms, hurricanes (go around or cross, kept choice per ship), crew brawls between rival ships in port | `sim/incidents.js`, `sim/insurance.js`, `sim/pollution.js`, `sim/reefs.js`, `sim/piracy.js`, `sim/patrols.js`, `sim/events.js` (weather), `sim/hurricanes.js`, `ui/hurricane.js`, `sim/brawl.js` |
| 10 | [world-events.md](10-world-events.md) | The order of the seas (the « Moral compass » on screen: world gauge, the six rules that slide with it, the special jobs it opens to everyone, the maritime council), random world events (oil shocks, refinery crisis, canals, strikes, recession…), ports closed by hurricanes, what each means for the player, the tenders and lots they bring, and disasters that spawn aid contracts | `sim/events.js`, `dark.darkDaily`, `sim/order.js`, `sim/seajobs.js`, `sim/council.js`, `ui/seaorder.js`, `ui/seajobs.js` |
| 11 | [grey-black-trade.md](11-grey-black-trade.md) | Embargo taint and sanctions fines, the always-on transponder, rewritten papers (removing the stamp), discreet parcels and customs, bribes, dark jobs, the Mafia's stars per gang city (contacts, favours, perks), the gang's partnership in an embargoed city, and grudges, seizures, aftermath news, blacklist, the blacklisted company's yearly big job | `sim/shady.js`, `sim/dark.js`, `sim/mafia.js`, `ui/mafia.js`, `ui/mafiastar.js`, `sim/shadow.js`, `sim/bigjob.js`, `sim/family.js`, `data/sanctions.js` |
| 12 | [finance-bank.md](12-finance-bank.md) | Cash, books, debt, credit limit, interest rate, overdraft, bank seizure, bankruptcy, taxes, net worth, shadow lender, large-fleet costs past twelve ships, the shareholders' pact (yearly promise in June: ship limit, bank ceiling, the shareholders' cut past the limit, the ship the board sells after a broken promise) | `sim/core.js`, `game.checkBank/monthly`, `sim/home.js` (`taxDue`), `actions.borrow/repay`, `ui/fleetcost.js`, `sim/pact.js`, `ui/pact.js` |
| 13 | [reputation.md](13-reputation.md) | Trust 🤝 and virtue 💚, caps, infamy, every source of gain and loss, who reads what | `sim/core.js` (standing), `sim/trust.js` (trust vs rivals, quarterly report), all callers |
| 14 | [rivalry-takeovers.md](14-rivalry-takeovers.md) | War room « QG stratégique » against a rival (five moves, official or under the table, paid in one to three resources, pawns, record inquiries, leak, yearly defences; then one tool per victory: force the sale of a ship, free a port from its gang, reopen a record, the family's moves), poaching, intel, tip-off, takeovers by size (2× the target's net worth), offer (+20 to +100 %), 3 % fee per try and the shareholders' vote a week later (with its film), bids | `sim/plots.js`, `sim/owntools.js`, `sim/forcedsale.js`, `sim/freeport.js`, `sim/reopen.js`, `sim/takeover.js`, `ui/bigboard.js` |
| 15 | [victories-honours.md](15-victories-honours.md) | Office levels, deeds, records, misdeeds, the four victories and their alerts, end of game, advisors (one guide per victory path: « La route » in stages, monthly tip) | `sim/victory.js`, `sim/honours.js`, `sim/perks.js`, `data/offices.js`, `sim/advisors.js`, `sim/course.js` |
| 16 | [ai.md](16-ai.md) | How AI companies decide: the computer leaders (roster, plans, brains, change of course) and the older AI (ship idle loop, daily fleet/treasury, new ships and fleet renewal, leanings, play styles), every AI-only knob | `sim/leaders.js`, `data/leaders.js`, `sim/brains/*.js`, `sim/ai.js`, `data/aistyles.js` + AI branches elsewhere |
| 17 | [victory-paths-index.md](17-victory-paths-index.md) | Every function and value that depends on the victory path (rules, the one « how close » scale (the road), computer brains and counters, advisors, leaders' lines, alerts, panels, end films): walk it when a victory changes | `sim/victory.js`, `sim/closeness.js`, `sim/brains/counter.js`, `sim/advisors.js`, `sim/leadersay.js` and the rest it lists |
| 18 | [first-game.md](18-first-game.md) | The guided first game (what opens when, Petruța's cards, advised first ship and contracts, goal chosen after the first month) and, for everyone, the monthly, quarterly and yearly letters and the short summaries | `ui/firstgame.js`, `ui/guide.js`, `ui/calm.js`, `sim/letter.js`, `sim/periods.js`, `ui/letter.js`, `ui/recap.js` |
| 19 | [trident.md](19-trident.md) | The Seven Seas Trident: every summer an advisor sets one game for every company (nineteen games, their prizes, the night of 15 September, the record « Le grand capitaine », how computer companies play it) | `data/trident.js`, `sim/trident.js`, `sim/trident/*`, `ui/challenge.js`, `ui/trident*.js` |
| — | [../balance/README.md](../balance/README.md) | Balance simulation: comparing two versions of the game on the same seeds (population, strategies, fleet, victories) | `tools/balance/compare.mjs`, `tools/balance/population.mjs` |
| — | [../balance/experts.md](../balance/experts.md) | Expert players: one per victory, in a player's seat, each trying to win its own path like someone who knows the rules (balance tool, not in CI); their brains also play the computer leaders | `tools/experts/play.mjs`, `sim/brains/*.js` |
| — | [../testing/profiles.md](../testing/profiles.md) | Tester profiles: the twelve AI testers picked by name for a test (expert bots, blind player types, specialists), their briefs and how to launch them | `tools/playtest/serve.mjs`, `tools/playtest/pd.sh`, `docs/testing/briefs/` |
| — | [../testing/analysis.md](../testing/analysis.md) | Analysis report: what each computer leader did month by month (trajectories, promises, decisions, opportunities, answers to threats, where its plan is stuck), graded on role, decisions and opportunities, with patterns across games (tool, not in CI) | `tools/analysis/run.mjs`, `tools/analysis/recorder.mjs`, `tools/analysis/checks.mjs`, `tools/analysis/report.mjs`, `tools/analysis/accuracy.mjs` (is the victory % right) |
| — | [../balance/lessons.md](../balance/lessons.md) | Balance lessons: what a measured run taught (trade, AI, victories, shippers, home ports, tax, ship prices) and the guard | — |
| — | [../code-health.md](../code-health.md) | Code rules: where shared helpers live (formats, storage, save upgrades), what `tools/code-check.mjs` enforces, known debt | `sim/format.js`, `ui/storage.js`, `sim/migrations.js`, `tools/code-check.mjs` |
| — | [../conventions.md](../conventions.md) | Interface, art, text and English conventions (screen sizes, ship art, map, menu, office, medals, logo, fonts, credits, icons) | `ui/*`, `i18n.js` |
| — | [../catalogue.md](../catalogue.md) | Every change since the first playable build, by part of the game, with what still stands today; the rules that changed more than once; what was taken out | — |
| — | [../changelog.md](../changelog.md) | What each release changed for players: new features and bug fixes (cause and guard) | — |

## How the systems connect

```
                         ┌──────────────── world events (10) ──────────────┐
                         ▼                                                 ▼
 ports & flags (02) ─► economy / market (04) ──► contracts (05) ──► voyages (08) ──► arrival
        │                    │    ▲                  ▲   │              │              │
        │                    ▼    │                  │   ▼              ▼              ▼
        │             trade, tenders, loans (06) ◄───┘ payments    sea risks (09)   inspections,
        │                    │                         & shippers   incidents,       customs, gangs,
        ▼                    ▼                             │        piracy, ice      sanctions (11)
   home-port perks (03)   bank & finance (12) ◄────────────┴────────────┴──────────────┘
        │                    │ ▲                                         │
        ▼                    ▼ │                                         ▼
   AI leanings (16)     net worth ──► office level ──► takeovers (14) ◄── reputation (13)
                             │                │                              ▲   │
                             ▼                ▼                              │   ▼
                      victories & honours (15) ◄─────── deeds/records ───────┘  credit, contracts,
                                                                                  loans, prospecting
```

Key cross-links (each is explained in the target file):

| Driver | Feeds into |
|---|---|
| **Flag** (`company.flag`, from the home port) | tax (monthly), crew wages, new-build subsidy, starting virtue (`rating`), bank `rate`, embargo stance (`ENFORCING`), AI `avoidsEmbargo` |
| **Trust** (`confidence`) | contract `minRep`, shipper `clientRep`, payment dispute odds, arbitration, credit limit, interest rate (not the shadow's), cargo-loan LTV and access, prospecting odds, financial-hub discount, reprieve odds; through reputation (the lower of trust and virtue) the buyout odds against you |
| **Virtue** (`virtue`) | reputation victory, image shippers' pay (`imageFactor`), inspection odds in image ports (`inspectVirtueK`) |
| **Infamy** (`company.infamy`, hidden part `secretInfamy` until found out) | caps both scores (`trustCap`/`virtueCap`, public part), blacklist at 80 (public + secret), "Le Juste" deed impossible, takeover inheritance (public part), buyout odds (public part: the target's −1 point each, the buyer's −0.5) |
| **Net worth** (`netWorth`) | war room defence price (1 % of yours, `defencePrice`; the money price of a move reads the target's assets, `warPrice`); office level → takeover eligibility, reputation victory level, prospecting; AI embargo-fine ceiling; takeover size test and price; family-first "biggest rival" |
| **Ship condition** (100 − the defects logbook, [07](07-ships-crew-equipment.md)) | sinking, inspection (threshold), insurance validity (`SEAWORTHY` 40), ship value, AI repair decisions; each defect: its incident's odds, fuel, knots, handling, detention (🏛) |
| **Embargo taint** (`ship.taint`) | sanctions fine on arrival in an enforcing port; feeds "Briseur d'embargo" misdeed |
| **Mafia stars** (`company.mafia[port]`, ✮1–✮4, `sim/mafia.js`) | contacts and favours from ✮2, that gang's board of dark jobs from ✮3 (only jobs at or below your star), perks (cheaper papers everywhere from ✮2 through the Mafia's friendship, then in that city a late job forgiven, no customs search); a shadow home starts at ✮2 |
| **Seasonal ice** | contract availability, dark jobs, contacts and the big job (an ice-class hull gets `ICE.iceClass` more days each side, `iceOpenTill`), escort fees, NSR routing, used market (no listings in ice) |
| **World events** | world prices, freight, cycle, ship index, canals, strikes, oil-crisis contract purge |

## Where do I change…? (quick lookup)

| Want to change | Go to |
|---|---|
| A port's goods, draft, terminals, repair yard, fees | `web/js/data/ports.js` (then `npm run build:distances` if coordinates change) |
| A strait or canal ships can take | `STRAITS` in `tools/build_world.mjs` (one cell wide: also `NARROWS` in `web/js/sim/routing.js`, at the centre of that cell), then `npm run build:world` (it rebuilds the distances too, about two minutes) and `node tools/build_currents.mjs` |
| A flag's tax / wages / loan rate / rating | `FLAGS` in `web/js/data/ports.js` |
| Home-port perks (lists, discounts, fines) | `HOME` in `web/js/sim/home.js` |
| Which countries are embargoed / enforce / are shady, each shady port's gang | `web/js/data/sanctions.js` |
| How often the dark jobs' song may play again with the same gang | `SONG_EVERY` in `web/js/ui/dark.js` |
| What a low reputation costs honest trade, what a gang star makes up for | `LOW_RESPECT` in `web/js/sim/lowrespect.js` |
| The first catch the Mafia hushes up: the star that opens it, days to do the job owed | `COVER` in `web/js/sim/cover.js` |
| How many profitable sales a gang city lets pass before its partnership, the loads, the cut kept, the star cap | `PARTNER` in `web/js/sim/mafia.js` |
| Ship names by language, AI company names, trading houses of bargain lots | `web/js/data/names.js` |
| Opportunity frequencies (tenders, bargain and dubious lots, auctions, golden and express deals) and the open cap | `OPPS`, `TENDER`, `TENDER_WHY`, `LOT`, `DUBIOUS` in `sim/trade.js`; `AUCTION` in `sim/auction.js`; `YARD_DEAL` in `sim/yarddeal.js`; `GOLDEN_CHANCE`, `GOLDEN_EXPRESS`, `GOLDEN_LEAD` (golden deals' lead over the port's other contracts) in `sim/economy.js`; event asks (`asks` on `EVENTS`) in `sim/events.js` |
| What follows an opportunity: days before the follow-up, share of the second call, days it is yours alone, growth, closures (notice, years, how many), pirates around an unaided port (length, spread, how many, which countries); the stories per good | `SEQUEL`, `SEQUELS`, `REBUILD` in `data/sequels.js`; rules in `sim/sequels.js`; the pirates' circle and odds `PORT_PIRATES` in `sim/piracy.js` |
| Freight pay level | `BALLAST`, `BALLAST_HOLD`, `FREIGHT_*`, `CYCLE` in `sim/economy.js` |
| Hurricanes: when a ship chooses, crossing damage and speed, detour shape, captain and rival choice, port closures (warning, days, backlog) | `HURRICANE` in `sim/hurricanes.js`; storm zones `ZONES` in `sim/events.js` |
| Giant ships' cargo and pay (pool of giant-size cargo in the world, prime de grand volume) and the car carrier's side cargo | `GIANT` in `sim/economy.js`; `ROLL_ON_GOODS` in `data/goods.js` |
| Grands travaux (ports that grow: projects per game, notice, list) | `WORKS`, `PROJECTS` in `data/works.js` |
| Trade margins | `SPREAD`, `goodSpread`, `GOODS[].spread` |
| How much and how long past trades weigh on a port's price | `TRADE_MARK` in `sim/economy.js` |
| Cargo loans: share lent, rates, term, fees; the short-loan fee; the limit shared with the bank | `FINANCE` in `sim/trade.js`; `LOAN_FEE`, `creditRoom` in `sim/core.js` |
| Home-port warehouse (build price, size, monthly costs, risks, insurance) | `DEPOT` in `data/depot.js`, rules in `sim/depot.js` |
| Bank: credit limit, overdraft interest (`BANK.overdraft`), seizure notice, low-cash pause, days before an empty company over its limit goes bankrupt (`BANK.emptyDays`); the shadow rate (shadow lender and blacklist: 10 % at ✮1, one point less per star) | `creditLimit`/`interestRate`/`BANK`/`SHADOW_LENDER` in `sim/core.js`, `checkBank` / `checkEmpty` in `sim/game.js`, `LOSS_KINDS` in `main.js` |
| Reputation sources | `VIRTUE_SOURCES`, `STANDING`, `TRUST` (trust vs rivals), starting trust `START_TRUST` (50 for every company), caps in `sim/core.js`; per-event deltas at the call sites listed in [13](13-reputation.md) |
| Incident / inspection / sinking rates | `RISK`, `INCIDENT_BASE`, `STRICT_FLAGS`, `IMAGE_PORT_FLAGS` in `sim/incidents.js` |
| Ship defects (the logbook): the 28 defects and their effects, points per defect, months before a minor worsens, wear per defect, what each yard size fixes, patch price, specialty discount, flown-in team, onboard fixes; repair prices; a detention's forced repair | `DEFECTS`, `DEFECT`, `PARTS`, `YARD_PARTS` in `data/defects.js`; `REPAIR_FACTOR`, `pointCost`, specialties in `sim/defects.js`; `DETENTION` in `sim/incidents.js` |
| Crew brawls in port (daily odds, trust won, days lost, rest between brawls) | `BRAWL` in `sim/brawl.js` |
| Victory thresholds | `VICTORY` in `sim/victory.js`, `HONOURS` in `sim/honours.js` |
| « Seul maître à bord », buy or break: the claim on a rival over its credit limit (days to recover, virtue lost, the 85 % warning), the dismantle of a blacklisted company (pirates' hunt: days, odds per ship, cap), the level for both doors | `BREAK`, `DISMANTLE`, `TAKEOVER.minLevel` in `sim/takeover.js`; buyout attempts from the shareholders `PACT.buys` (by tier), the computer's sight `PACT.aiSight` in `sim/pact.js` |
| Advantages of deeds, records and misdeeds | `PERKS` and one function per advantage in `sim/perks.js` (the shadow bank's 40 / 60 %: `SHADOW_BANK` in `sim/core.js`); texts `perk` (a few words) and its hover `perkMore`, one-line goal `text` and hover `more` in `sim/honours.js`; table in [15](15-victories-honours.md) |
| The Salon naval parade (ports, notice, the reminder a month before, ships per company, anchors for age, virtue per anchor and cap, prize and its trust line, the jury's favourite, rivals' lead and repair budget, the fire ship: price, star, odds of being caught, virtue and fine, the virtue kept without a parade, the rivals' day and odds) | `SHOW` (`SHOW.fireship`) in `sim/boatshow.js`, its order moves `ORDER.moves.fireship` / `foiled`; the deed's wins `HONOURS.pavois`; its advantage `PERKS.press` |
| The Salon naval ceremony's opening: which host ports get the harbour at dawn (`EAST_LON`), its timings; the ship shown each year (`STAR`); the four curtains with their friezes, their order and durations (`RIDEAUX`) | `web/js/ui/salonopening.js`; `web/js/ui/salonscenes.js`; `web/js/ui/salonrideau.js` ([15](15-victories-honours.md)) |
| The Seven Seas Trident: dates, every number of the nineteen games and of the prizes; the hosts, their games and their words; Max's odd cargoes | `TRIDENT`, `TRIDENT_HOSTS`, `TRIDENT_GAMES`, `ODD_CARGO` in `data/trident.js`; texts of the special edition in `data/tridentpress.js` |
| The sailing ship's speed: prevailing winds by latitude | `WINDS` in `sim/sail.js`; knots `good`, `bad`, `least` in `TRIDENT.race` |
| Where each film of the night of the Trident starts in the song, when its crowd and fireworks play and how loud; how long its news holds the front page | `EVENING`, `FIREWORKS` in `ui/challenge.js`; `TRIDENT_DAYS` in `ui/newspaper.js` |
| Shadow leader's big job (pay, yearly wait, date, customs watch price and odds, the three jobs and their events) | `BIG`, `BIG_KINDS` in `sim/bigjob.js`; events through `closeSuez`, `oilGlut` in `sim/events.js` |
| The family's moves (prices, six months, once a year: silence, bought council, customs on the payroll) | `FAMILY`, `FAMILY_MOVES` in `sim/family.js` |
| Order of the seas (what moves it, drift, world events' push, warnings, the six rules that slide) | `ORDER` (`world`: events and step), `PREMIUM_REP`, `PREMIUM_SHARE` in `sim/order.js`; warnings `ORDER_SAY` in `sim/game.js`; table in [10](10-world-events.md) |
| Special jobs of the order of the seas (danger convoys, State cargoes: pay, odds, how often, days to take one) | `ORDER.jobs` in `sim/order.js`; `sim/seajobs.js` |
| Maritime council (seat, yearly measure, notice, length, effects) | `COUNCIL`, `councilOn`, `charterK` in `sim/order.js`; seat and choice in `sim/council.js` (`MEASURES`), window in `ui/council.js` |
| Large-fleet costs past twelve ships (free ships, step), and the rivals' fleet limit | `FLEET` in `sim/core.js`; `AI_OVERHEAD_SHARE`, `AI_OVERHEAD_MAX`, `shipLimit` in `sim/ai.js`; screens in `ui/fleetcost.js` |
| Shareholders' pact (year-1 charter, tiers: ships and bank ceiling, the four promises, verdict thresholds, reputation bonus, penalties, make-good price, the shareholders' cut per extra ship, meeting month, letters, days to pick) | `PACT` in `sim/pact.js`; the bank share outside the pact `BANK.lend` in `sim/core.js` (`bankShare`); the blacklist's shadow bank, which ignores the pact (`SHADOW_BANK` in `sim/core.js`: `credit` 40 %, `full` 60 % for « Ennemi public numéro un », `creditShare`); the ship the board sells after a broken promise has no knob (one ship: `saleDue`, `boardPick`, `boardSales` in `sim/pact.js`); computer picks `aiPick` / `TASTE` in `sim/pact.js`; screens in `ui/pact.js` (the shades of the promise grid: `SAFE` 1.5 × the goal for « sûr », `FAR` 40 % for « très risqué »), `ui/fleetcost.js` |
| Map: arrows of the routes, ice plates, pirates' dark water and flag, coral reefs (`LAGOON`, `ATOLLS`, `FLAG` in `ui/mapreefs.js`), contracts shown for a waiting ship, month's snow, night, moving sea, storms, Santa (23 to 25 December), easter egg ships | `ROUTE` in `ui/maproutes.js`, `ICE_PAINT` in `ui/mapice.js`, `WATER` and `FLAG` in `ui/mapzones.js`, `CLOTH` in `ui/mapflag.js`, `MAP_OFFERS` in `ui/panel-ship.js`, `TAG` in `ui/mapoffers.js` and `veil` in `ui/mapink.js` (how pale the map turns), `COLD` in `ui/tilekit.js`, `NIGHT` in `ui/mapambient.js`, `SHORE` in `ui/mapsea.js`, `WATER` and `INK` in `ui/mapwater.js`, ocean currents `FLOW` (size, speed, density) and `INK` (colours) in `ui/mapcurrents.js`, their path and strength `AXES` in `tools/build_currents.mjs`, `ROLL` in `ui/maprollers.js`, the summer challenge's marks `FEW`, `LEAN`, `ROUND` and `COST` in `ui/maptrident.js`, `PEN` in `ui/mappen.js`, `LIFE` in `ui/mapstorm.js`, `SPACE` in `ui/mapstormspace.js`, `TRIAL` in `ui/mapgl.js` (weak graphics cards), `SANTA` in `ui/mapsanta.js`, effects of the easter egg names (`TRAIL`, `COAT`, `DIVE`, `GHOST`, `WHALE`, `CLONE`, `FISHING`, `DRAGON` in `ui/mapeggs.js`, `FOG`, `SIRENS`, `BEAM`, `STRETCH`, `LEAP`, `ROOM`, `PIECES`, `CRACKS`, `EYES`, `MELT` in `ui/eggtouches.js`, `TRAILS`, `COATS`, `EGG_FINE` in `ui/eggpaint.js`); pictures only, except the contracts' figures, taken from their tiles |
| Top bar: from which sum the digits spin; how loud the flaps are, from how many tiles the big reshuffle plays, how far apart two sums are heard, how long a sum waits for the other sounds | `SWING`, `CLACK` in `ui/ribbon.js` (the level under which a sound counts as finished: `HEARD` in `ui/audio.js`) |
| Top bar: speed of a flip, of a box unrolling, turns of a big sum | `FLAP` in `ui/flap.js` |
| Top bar: the pen's paper (off by default; px per day, days of ink, how long « Arrivé » stays, room under which it rolls up) | `PEN`, `penOn` in `ui/hudpen.js` |
| Small films: how many wait, speed of time meanwhile, room needed under a letter; which films stay in the center; how long a film lasts | `QUEUE`, `SLOW`, `TALL` in `web/js/ui/smallfilm.js`; `big` in `SCENES` (`ui/scenes.js`), `BIG_EVENTS` in `ui/scenes-world.js`; `wait` in `SCENES` |
| Newspaper: days of news on the page, lines per column, when the lead's text counts as long | `FRONT_DAYS`, `RIVALS_MAX`, `MARKETS_MAX`, `BRIEFS_MAX`, `OWN_MAX`, `LONG` in `ui/newspaper.js` |
| Look of the game: the ready-made looks, a new choice in the panel, its pictures; when Petruța's card shows | `LOOKS`, `FAMILIES`, `TOUCHES` in `ui/looks.js`; `node tools/looks/pictures.mjs`; `QUIET` in `ui/lookcard.js` |
| Dark mode: palette, exceptions, what stays as by day | `web/css/dark.css`, `OBJECTS` in `ui/darkmode.js`; map inks in `ui/mapink.js`, night ground `DARK` in `ui/tilechart.js` |
| Pixel maps: size of a dot, size and density of the small drawings | `DOT` in `ui/mapstyle.js`; `KINDS` in `ui/tilepixel.js`, `HD` in `ui/tilehd.js` |
| First game: when each part of the screen opens, when the goal is chosen, when the guide ends, days between two cards, when a repair is advised | `GATES`, `END_DAYS`, `QUIET` in `ui/firstgame.js`; `GAP`, `STEPS`, `WORN`, `REPAIR_SHARE` in `ui/guide.js` |
| Letters (month, quarter, year): how many facts, from which size a move or a cost is said, how long they stay; when a ship's logbook names what held it back | `LETTER` in `sim/letter.js`, `PERIOD` in `sim/periods.js`, `SHOWN_MS` and `LONG_MS` in `ui/letter.js`, `FREE` in `ui/recap.js` |
| The customs bribe: envelopes and odds, the seas, the hunt and the gang's stars, the year of memory, price rise, search factor, gauge that replaces the officers | `BRIBE` in `sim/bribe.js` |
| What respect brings every company: the trusted carrier's pay by step (60, 70, 80, 90) and the monthly lift of the compass under 60 | `TRUSTED.steps` in `sim/clients.js`; `ORDER.lift` in `sim/order.js` |
| A parcel found: the fine and the virtue of the year's first catch, then of the next ones, and the floor | `SEIZURE` in `sim/shady.js` |
| Deeds and misdeeds that count as a record for the legend (how many for one, how many times) | `BADGES` in `sim/honours.js` |
| Denouncing a shipper: virtue of the first one, how much each repeat since 1 January loses (half), its lift to the order of the seas | `DENOUNCE_REP`, `DENOUNCE_WEAR` (`k`) in `sim/clients.js`; `ORDER.moves.denounce` in `sim/order.js` |
| The embargo fine: share of what the ship traded, floor, ceiling, cut under a flag that does not enforce | `SANCTION` in `sim/shady.js` |
| Virtue lost when an embargo fine falls | `SANCTION_VIRTUE` in `sim/shady.js` |
| Advisors: what finishes a step, how long a step waits before the next, how far apart two lines are, moment and monthly-tip thresholds, when freight counts as falling, when leaving the road is said | `ADVISE` in `sim/advisors.js` (steps: `routeOf`, `basicsOf`; moments: `momentsOf`; money: `moneyMood`; cash gone: `brokeLine`; off the road: `offRoad`). What they say, one page per character, and the longest line (`WORDS` 18): `data/advisorlines.js`, counted by `node tools/advisor-lines.mjs` |
| Advisors' « Montrez-moi »: which screen each key opens | `SCREENS`, `showMe` in `ui/advisors.js` |
| How fast a character's words write themselves; the telegraph heard meanwhile; the two notes when they start and the pause after | `FRAME_MS`, `timeline`, `GREET_FRAMES` in `ui/advisors.js`; `KEYING`, `telegraph`, `greeting` in `ui/sounds.js` |
| Where an old or merged tab leads (page, part to scroll to, fold to open) | `PLACES` in `ui/places.js` |
| How many ports Set sail lists before « Tous les ports » (with a contract, buying the cargo, nearest) | `DEST_SHORT` in `ui/panel-ship.js` |
| On course or really behind (first check, checks, the three words, the richest road's pace, the other road, warning gap, leaders' switch) | `COURSE` in `sim/course.js`; the moves per lagging part `SHARED.lag` in `data/advisorlines.js` |
| How close to each victory (the road: fixed points per part, 75 = everything ready), who threatens a company (0.5 and 15 points ahead of it) | `closeness`, `ROAD`, `LEAD_RULE` in `sim/closeness.js` |
| Countering whoever leads (effort, share of the fleet, weight of your strongest sea, weekly look) | `COUNTER` in `sim/brains/counter.js` |
| War room « QG stratégique » (money share and floor, trust, virtue, infamy, pawn days, lent-ship days, loyalty, wear, effect per step ×1/×1.5/×2, six months between the same move, lever days, leak odds and its cost, defence price and length, each move's effect per step, computer players' gap) | `WAR` in `sim/warroom.js` |
| The proof a contested record asks (per record, × the step) | `PROOF`, `PROOF_MULT` in `sim/proofs.js` (the named goods and ports: `newProof`) |
| The price of the war room's two new tools (free a port, reopen a record: 5 % of your value) and how often (once a year) | `OWN` in `sim/owntools.js` |
| Freeing a port (cargoes, months, how long the gang is gone, when refined oil is asked, the least virtue a computer player wants) | `FREE` in `sim/freeport.js` |
| Reopening a record (months, the half you must have done, the two proofs, when a computer player tries) | `REOPEN` in `sim/reopen.js` |
| Forcing the sale of a rival's ship (5 × its value, half of it to the owner, virtue lost, the week of notice, the fifth of a fleet a year, when a computer company does it or keeps its ship); how much it scares the shareholders (points per share of the fleet, cap, a year) | `FORCED` in `sim/forcedsale.js`; `TAKEOVER.odds.scare`, `scareMax`, `scareDays` in `sim/takeover.js` |
| The five war room moves (resources accepted per route, path they aim at) and the three defences | `MOVES`, `RES`, `ROUTES`, `DEFENCES` in `sim/warroom.js`; screen in `ui/warroom.js` (Office → QG stratégique), its room painted in advance (`web/img/office/qg-*.webp`, one per office level and per blacklisted level: `LOOK` in `tools/office-rooms/war.py`), the live table screen in `ui/wartable.js` (`RADAR`: seconds per turn, trail, metres between rings; `FRAME` in `ui/warroom.js`: ms between two pictures; `STAGE` there: papers' margin, near edge, share of a tall window given to the wall) |
| How long the airlock entry into the War room lasts, and its sound; the sound of its move push buttons | `MOTION.warRoom` in `ui/motion.js`; `airlock` in `SAMPLES` and its gain in `ui/audio.js`; `press` in `SAMPLES` (`web/sons/qg-bouton.mp3`) and its gain |
| The sail heard when Set sail opens on a city chosen elsewhere | `sail` in `SAMPLES` (`web/sons/voile.mp3`) and its gain in `ui/audio.js`; played by `app.sailTo` (`main.js`) |
| Computer players in the war room (monthly odds, cap, « rich » for a second resource; what each leader's path never pays; when a move stops something; when only the end of a victory is left) | `AI_WAR`, `AI_PAYS`, `moveBites`, `nearWins` in `sim/warroom.js`; a leader's gap `WAR.aiEvery` through `Expert.warMove` in `sim/brains/base.js` |
| How a computer brain pays for its goal: « nearly as good » (10 %), a clearly better ship (1.4×), the time a ship is kept before a swap or a sale for the shareholders' limit (730 days), safety cushion | `BASE.tie`, `better`, `swapDays`, `cushion` in `sim/brains/base.js` |
| How a computer brain learns what each ship model really earns: ships tracked 180 days or more, weight of the plain estimate (3 ships) | `BASE.learnDays`, `learnPrior` in `sim/brains/base.js` |
| Which difficulty seats the new experts, and how often rivals miss at each level | `AI_EXPERTS`, `AI_MISS` in `data/aistyles.js`; starting cash `DIFFICULTIES` in `sim/game.js` |
| How many on-time deliveries give back the trust a doubt took (10) | `TRUST.answer` in `sim/core.js` |
| How much the new experts pay for records whose perk helps them, and when they race the Legend for one | `RACE` in `sim/brains/records.js` |
| How the new experts (Hard, Very hard) weigh money, ships, fines and the victory's share of the profit | `PLAN` in `sim/brains/planner.js`; how far ahead they look `AHEAD` in `sim/brains/ahead.js`; each road's own values at the top of `sim/brains/roads/*.js` |
| When the respect leader starts guarding a clean deed: that work under 10 % of its profit over the last 12 months (also the window of its reputation trend) | `RESPECT.cleanShare`, `months` in `sim/brains/reputation.js` |
| Each computer leader's appetite for risk (debt, credit kept free, months of cash, risky-work odds, share of cash for a war room move's money, what it dares promise the shareholders) | `risk` on each leader in `data/leaders.js`; the experts' neutral one `RISK_NEUTRAL` in `sim/brains/base.js` |
| What the computer leaders say and when (lines per moment, gap between two lines) | `LEADER_LINES` in `data/leaderlines.js`; `LEADER_TALK` in `sim/leadersay.js` |
| The advisor names who leads (gap) | `ADVISE.leadEvery` in `sim/advisors.js` |
| Standing orders (gates, captain's fee, repair thresholds, call delays, captain's search range) | `ORDERS`, `canLine`, `canCaptain` in `sim/orders.js` |
| Computer leaders (who, company, home port, plans and their odds, motto; the plan → leaning table) | `LEADER_ROSTER` in `data/leaders.js`; `PLAN_LEANING` in `sim/leaders.js`; portraits in `tools/portraits/`, then `python3 tools/portraits/bake.py`; switch of plan: `COURSE.switchAfter` / `switchEvery` / `alarm` in `sim/course.js` |
| AI behaviour | `sim/ai.js` (+ `aiTakeover` in takeover.js, `aiPlots` in plots.js (shipper poaching), `aiWar` / `aiDefence` in warroom.js, `aiForcedSale` in forcedsale.js, dark-job AI in dark.js); play styles `AI_STYLES` in `data/aistyles.js`, fleet renewal `AI_RENEW` in `sim/ai.js` |
| Player-facing text | French string in code + English entry in `web/js/i18n/en.js`, then `node tools/i18n-check.mjs` (fails on any French left in English, glued fragments included) and `node tools/i18n-screens.mjs` (same, on the real screens) |

## Glossary (French identifiers)

| Code | Meaning |
|---|---|
| `confidence` / `virtue` / `reputation` | trust / virtue / min of the two |
| `customs[port]` | an officer who knows the company (`until`, `n` arrangements) or a refusal (`until`, `no`) (`sim/bribe.js`) |
| `mafia[port]` | the gang's star for this company, ★1–★4, and its mission counters `p` (not reputation!); `favours`, `mafiaLoans`: favours found and loans out (`sim/mafia.js`); ships carry `envelope`, `hideout`, `contacted` |
| `partner[port]` | the gang's partnership in an embargoed city: profitable sales it saw `deals`, loads `owed` before `until`, a load's minimum `min`, pay-off price per load `unit`, last racket `last` and its loads `n` (`sim/mafia.js PARTNER`) |
| `cover` | the one catch the Mafia hushed up for this company: null while unused, then the job owed (`until`, `bill`, `virtue`) and how it ended `end` (`sim/cover.js`) |
| `trident` | the yearly challenge: next host, this summer's game, last evening, every win (`sim/trident.js`, [19](19-trident.md)); also its line in the books |
| `errand` | what a ship will do on arrival for the summer's challenge: `{k: 'flag' \| 'search', port}` |
| `gift` | the host who gave this ship as a prize: the shareholders do not count it |
| `harbours` | the ports a company won from Petruța: no fee there, rivals' fees, the port's home bonus (`isHome` in `sim/home.js`) |
| `favour` | Viktor's friend: wipes the next fine, detention or seizure, once (`sim/trident/favour.js`) |
| `trust[port]` | old gangs' trust, read once by `mafiaFromTrust` to convert a save |
| `darkBoard[port]`, `darkOfferAt[slot]` | the jobs on each gang's board for this company; when a job was last taken from a slot (`port` or `port:sanction`) |
| `infamy`, `secretInfamy`, `blacklisted`, `crossed` | dark-job stain (public, secret file), international blacklist, has done a dark job |
| `taint` | embargo mark on a ship (365 days) |
| `contraband` / `dark` | discreet parcel on board / full dark cargo on board |
| `busyWhat` | port activity: `fouille` (looking for Viktor's crate), `chargement`, `déchargement`, `réparation`, `détention`, `saisie`, `retenue`, `otages`, `confisqué`, `recrutement`, `réarmement`, `installation`, `démarchage`, `inspection` / `refonte` (yard survey, end-of-life refit; older saves' `visite` is renamed by `fillDefaults`), `papiers réécrits` (rewritten papers), `convalescence` (crew recovering after a lost brawl, `sim/brawl.js`) |
| `status` | `port`, `sea`, `laidup` |
| `plan` | queued departure `{to, speed, autoRefuel}` |
| `orders` | standing orders: `{kind, calling, …}` with kind `line` or `captain`, or `null` (by hand) |
| `brawlT` | last crew brawl on the quay (`sim/brawl.js`): 30 days' rest before the next |
| `fuelDeal` | Mécaniciens experts at rank 3: full tank at departure when fuel is a good deal (tick, [07](07-ships-crew-equipment.md)) |
| `pendingDelivery` | contract id waiting for unloading to finish |
| `hon` | honours counters (deeds, records, misdeeds) |
| `leaning` | AI temperament (the victory it aims at): `batisseur`, `vertueux`, `conquerant`, `ombre` |
| `style` | AI play style (how it plays): `maison`, `flambeur`, `pionnier`, `ferrailleur`, `geants`, `requin` (`data/aistyles.js`) |
| `portKind` | home-port perk: `ombre`, `place`, `choix`, `hiver`, `famille`, `mafia`, `marins`, `oreille`, `chantier`, `verte` |
| `negoce`, `fret`, `sinistres`, `discret`… | accounting books (`BOOK_LABELS` in `core.js`) |
| `queuedNotes` | UI notifications produced outside the daily `notes` array, flushed by `plotsDaily` |

## Every tuning knob (moved from CLAUDE.md, 2026-12-17)

The full list of balance knobs and where each lives (the table « Where do I change… » above is the quick lookup).
A new knob gets its line here in the PR that adds it.

- Tuning knobs: `BALLAST` / `BALLAST_HOLD` / `FREIGHT_*`, `SPREAD` (trade
  margins), `TRADE_MARK` (mark past trades leave on a port's price: size, days), `CYCLE` (freight cycle amplitude), `AGING` (used-ship depreciation,
  ageing costs), `AI_FLEET` (AI fleet cap) in `web/js/sim/economy.js` (all
  mirrored in `TUNING` for test sweeps); `RISK` and rates in
  `web/js/sim/incidents.js` (with `DETENTION`: a detention's yard surcharge, hours, flown-in team time); the defects
  logbook (owner's picks 2026-12-19: `DEFECTS` the 28 defects, their effects `fx`, wear weights `w`, incidents and texts;
  `DEFECT`: points per minor / serious, `worsenDays` 180, `warnDays`, `wearStep`, deck wear per handling hour `handHour`,
  `patch` share, flown-in `team` factor, `atelierDays`, `crewDays` (Entretien rank 3's deck fix), `nanoDays`, `specialty` 0.8, `depth`, `dryDockDays`, failed start
  and mooring delays and bill; `PARTS` shares; `YARD_PARTS` what each yard size fixes) in `web/js/data/defects.js`, repair
  prices `REPAIR_FACTOR` and `pointCost` in `web/js/sim/defects.js`, the map's smoking ships `SOOT_KNOTS` in
  `web/js/ui/mapships.js`; the look of the ships on the map: company light `NEON`, wakes `WAKE`, and for the side view its light `SIDE_SUN` and pushed heights `RISE` in `web/js/ui/shiprender.js`, length `mapLength` and map colours `TONES` in `web/js/ui/shipmesh.js`, camera of the three views `PITCH`, flat wake of the side view `SIDE_WAKE` and pictures kept `KEEP` in `web/js/ui/mapheading.js`; pirates (`PIRACY`: reputation defence `repFrom` / `repDef`, pirate wave event, recession and drought boosts; dormant zones' `wake` order in `PIRACY_ZONES`) in `web/js/sim/piracy.js`; crew brawls between rival ships in port (`BRAWL`: daily odds per shared port, trust won, days lost, rest between brawls; owner's pick 2026-12-14) in `web/js/sim/brawl.js`; fragile coasts (`FRAGILE`: clean-up factor, virtue loss, hull-ban days; `fragile` on 12 ports) in
  `web/js/sim/pollution.js`, coral reefs (`REEF`: draught that goes around, years grey, healing days, price and virtue of replanting, card days, how often the world hurts one and the share of heat waves, computer companies; `REEFS`: the six polygons, then `npm run build:distances`) in `web/js/data/reefs.js`, outside tanker's spill `OUTSIDE_SPILL` (about one every four years) and the sanctions lift on Iran and Venezuela when order prevails (`EMBARGO_LIFT`: gauge, months, return line, notice) in `web/js/sim/events.js`; flag `tax` / `crew` in `web/js/data/ports.js`;
  shippers (`RESERVE_*`, `DENOUNCE_HIT`, `DENOUNCE_REP`, `DENOUNCE_WEAR` (each repeat since 1 January counts `k` of the one before), `AI_DENOUNCE`, `GRUDGE_DAYS`, `GRATITUDE`, emergency contract abandon `ABANDON`: penalty share of pay, trust, shipper's refusal days,
  `clientDemand`) in `web/js/sim/clients.js`; shipper poaching (`EXPOSE`, `SCANDAL`, price, `AI_POACH_CHANCE`) in `web/js/sim/plots.js`;
  per-goods trade spread `goodSpread`, `GOLDEN_CHANCE`, express golden deals `GOLDEN_EXPRESS` and the golden deal's lead over the port's other contracts
  `GOLDEN_LEAD` (priced +50 %, shown gold at +25 % for the viewing ship, owner's pick 2026-12-12), giant ships' cargo pool and
  prime de grand volume `GIANT` (owner's pick 2026-12-11) in `economy.js`, the car carrier's side cargo `ROLL_ON_GOODS` in `data/goods.js`; ports that grow (« Grands travaux », owner's pick 2026-12-11: `WORKS` count, lead, notice, end, and the 25 `PROJECTS`) in `web/js/data/works.js`; crew skill
  effects, `XP_STEPS`, `PORT_XP` (days of experience for the company's first deal in a port), `FAST_REPAIR_HOURS` (Entretien rank 3), `CREW_CARE` (wear cut per rank on each crew's part of the ship, Mécaniciens' speed per rank), `TALK` (Beaux parleurs), `STOWAGE` (Logisticiens) and `FIGHTERS` (Combattants: lookouts' rank and approach bonus, insurers' bonus) in `web/js/sim/crew.js`, crew fuel and repair advice
  (`ADVICE`: reach, trend, "better elsewhere" margin, yards listed) in `web/js/sim/advice.js` with `FUEL_STEPS` in `economy.js`, highest prices offered for the automatic refuelling of 2030+ ships (`AUTO_FUEL_CHOICES` in `web/js/sim/actions.js`), crew levels (`CREW_LEVELS`: wage, safety, `fight`, the free fourth
  level unlocked by the Vieux briscards skill) in `web/js/data/ships.js`; the looks of a model (`SHIP_LOOKS`, `BY_AGE`: building years of each; drawings `LOOKS` in `web/js/ui/shipshapes.js`) in `web/js/data/ships.js`; the yards' colours for a new ship (`YARD_PAINTS`, no effect on the game) in `web/js/data/paints.js`; yard surveys (`SURVEY`: every 5 years, early window,
  one reminder `remind` and the automation's yard trip `sail`, price shares by age, end-of-life refit, grace before the first date, certificate of convenience price, virtue and
  odds) in `web/js/data/ships.js`, AI refit-or-scrap ratio `AI_REFIT_MAX` in `web/js/sim/ai.js`; hurricanes (`HURRICANE`: force that
  makes a ship choose, hours looked ahead, crossing speed, hull and cargo hit per force step, worn-hull factor, detour weight
  and rejoin, longest wait, captain's day value, the Gambler's discount, port closure distance, warning, days per force and
  backlog; owner's pick 2026-12-14) in `web/js/sim/hurricanes.js`, storm zones `ZONES` in `web/js/sim/events.js`; ice (`ICE`: announcement delay,
  ice-class extension, icebreaker escort fees, end-of-season contract premium,
  Northern Sea Route safety horizon) in `web/js/sim/ice.js`, seasonal windows (`ice` on
  ports in `web/js/data/ports.js`, `ICE_PASSAGES`), Arctic fee `CANAL_FEE.nsr` in `economy.js`;
  dark jobs and pro bono (the VIP passenger and the Mafia vendetta `VIP`: customs factor and floor, days held, vendetta length, blood price, blast share, AI pay; `DARK` incl. `board` days a job stays on a gang's shared board, `homeCooldown` for the private board at a shadow home and `rivalry`, the pay cut while two companies are ★3+ with a gang, `DARK_KINDS` pay/infamy/star `lv`/customs weight `detect`, closed destinations once blacklisted (`BACK_DOORS`: migrants' landing ports; `DROP`: drugs dropped off the closed port, coast guard × `risk`), sanctioned cargo `SANCTION`: goods, pay × an ordinary freight, infamy, share of a dark job's order move, customs weight `detect`, star per good `lv`; `CHARITY`) in `web/js/sim/dark.js`,
  the Mafia's stars per gang city (`MAFIA`: `ladder` missions per star, `regain` missions of any kind that bring back a star taken by a rival (2), `keep` the star a customs catch leaves in place (✮3), shadow-home star, board star, contacts wait / odds /
  tier draws / days kept, loan share / bounds / days / rate / late and never odds, envelope pay / days to bring back, hideout
  days / pay a day / raid odds by discretion, `friend`: the Mafia's friendship (window, points and papers discount per level), `ties` per star and cap: « Frapper ses affaires » under the table hits harder, AI odds) and the gang's partnership in an
  embargoed city (`PARTNER`: profitable sales let pass `free` in `window` days, the warning sale `warn`, loads `loads` and
  `more` per repeat within `again` days, days to run them `days`, share kept `keep` (`homeKeep` at the company's own home port), a load's minimum value `loadMin`,
  star cap `starCap`, the refusal grudge `grudgeDays`, AI pay-off cash `ai.payCash`) in `web/js/sim/mafia.js`,
  the first catch hushed up by the Mafia (`COVER`: the `star` that opens it, the `days` to do the job owed) in `web/js/sim/cover.js`, virtue lost when a dark cargo is found `DARK.caughtVirtue` in `web/js/sim/dark.js`,
  low reputation on honest trade (`LOW_RESPECT`: reputation it starts under `from`, price lost per missing point `perPoint`,
  points a silver star is worth `perStar`) in `web/js/sim/lowrespect.js`,
  the family's moves of a shadow company on the blacklist and ✮4 in all four countries (`FAMILY`: days each lasts, days
  between two buys; `FAMILY_MOVES`: price of the code of silence 30 M$, the bought council 40 M$, customs on the payroll
  20 M$) in `web/js/sim/family.js`,
  the blacklisted company's yearly big job (`BIG`: yearly wait, re-offer days, pay 10–16 M$, date lead, infamy, customs watch
  share and odds, order move, AI cash and dump; `BIG_KINDS`: ships, destinations, event lengths) in `web/js/sim/bigjob.js`,
  infamy reputation cap `repCap` in `web/js/sim/core.js`; city tenders (`TENDER`: frequency, premium as a multiple of
  the good's natural spread with a floor and a cap, quantity, duration; reasons and thanks `TENDER_WHY`), bargain lots
  (`LOT`: the reverse, a small discounted lot from a named trading house, trust per purchase), dubious lots (`DUBIOUS`:
  gang lots in shady ports, rewritten-papers surcharge, customs odds and penalty), the cap on open opportunities
  (`OPPS`, world news: tenders, lots, dubious lots, auction, aid), what follows an opportunity (`SEQUEL` in `web/js/data/sequels.js`, owner's pick 2026-12-22:
  `wait`, `give`, `share`, `first`, `grow`, `close`, `pirates`; the circle around an unaided port `PORT_PIRATES` in `web/js/sim/piracy.js`: `radius`, `odds`, `knots`, `strength`) and cargo financing (`FINANCE`: share lent and rate per port profile, destination bonus, track record,
  60-day term, late and early-repayment fees) in `web/js/sim/trade.js`, its short-loan fee (`LOAN_FEE`: share, days) and the limit shared with the bank (`creditRoom`) in `web/js/sim/core.js`; ship auctions (`AUCTION`: frequency, starting
  price, step, bidders' ceilings) in `web/js/sim/auction.js`; yard specialties (`YARDS`: `free` option, Busan `sooner` / `soonerTypes`,
  Singapour `fullTank`, Rotterdam `wear`, owner's picks 2026-12-12) in `web/js/sim/actions.js` and cancelled yard orders (`YARD_DEAL`:
  frequency, days on sale, build days, cut, half built, extra option, rival odds; `AI_YARD_DEAL` cash in `ai.js`) in `web/js/sim/yarddeal.js`; event asks (`asks` on `EVENTS`: tenders or lots a shortage or
  surplus opens) in `web/js/sim/events.js`; virtue for a city in need `VIRTUE_SOURCES.tenderNeed` in `core.js`; AI opportunity
  cost of cash locked in cargo `AI_CAPITAL_COST` and the largest possible embargo fine it accepts `EMBARGO_FINE_MAX`
  (share of net worth) in `web/js/sim/ai.js`; prospecting for shippers (`PROSPECT`: duration,
  odds per port size / reputation / loyalty / office / negotiation skill, lead share and range, pay) in
  `web/js/sim/prospect.js`; the course judge (`COURSE`: first check month `from`, `every`, behind / really behind gaps `behind` / `far`, the 75 %-while-under-50 % rule `alarm`, « Le plus riche »'s net-worth shares `rich` with its pace `pace` and no-end horizon `endless`, the other road's floor `road`, the advisor's warning gap `say`, a leader's switch `switchAfter` / `switchEvery`) in `web/js/sim/course.js` and its moves per lagging part (`SHARED.lag`) in `web/js/data/advisorlines.js`; how close each company is to each victory (`closeness`, the road; `ROAD`: points per part, `last` 25, `level` 10, `reputation` deed 9 and rep 20 from 50, `legend` place 15, chase 10 and proof 5 (lost by a contested record), `shadow` list 10, star 10, order 25, `domination` rivals 65 with size 0.4, cash 0.2, never 0.6, then pay 15 and offer 10), who threatens a company (`LEAD_RULE`: `front` 0.5, `ahead` 0.15) in `web/js/sim/closeness.js`; the brains' counters (`COUNTER`: `full`, `ships`, `strong`, `every`) in `web/js/sim/brains/counter.js`; a goal step « nearly as good » as the best (`BASE.tie`), a clearly better ship (`BASE.better`) and the days owned before a swap (`BASE.swapDays`), the experts' neutral appetite for risk (`RISK_NEUTRAL`) and the legend brain's parcel share `SHADY`, giant size `GIANT` and office levels for records `RECORDS_FROM` (level 4)
  and yard orders `BUILDS_FROM` (level 3) in `web/js/sim/brains/`; the legend plan's size records from office level 5 (`SIZE_FROM` in `web/js/sim/brains/legend.js`); each leader's appetite for risk (`risk`: `debt`, `free`, `months`, `odds`, `campaign`, `promise`) in `web/js/data/leaders.js`; the new experts of Hard and Very hard (`AI_EXPERTS` in `web/js/data/aistyles.js`): `PLAN` (cash floor, cushion, `hurdle` a ship must earn, largest fine `stake`, embargo calls `visits`, `share` of the profit for the victory, `price` of a road point, `near` the last points worth more, `years`, `regain` months to win back a point of virtue, `grow`, sums a ship's cargo is priced at `steps`, how far past its cash the first ship and its repairs may go `opening`, largest share of the assets kept for an inquiry against the Legend `chest`, days between tables `every`) in `web/js/sim/brains/planner.js`, `AHEAD` (days looked ahead, trips, lanes) in `web/js/sim/brains/ahead.js`; the leaders' lines (`LEADER_LINES`) in `web/js/data/leaderlines.js` and their gap (`LEADER_TALK.gap`) in `web/js/sim/leadersay.js`; advisors (`ADVISE`: Petruța's months before the end (« Le plus riche »), hold months, monthly-tip thresholds: why trust or virtue fell `fallMin` / `fallEvery`, empty share, one-way ships left out `oneWay`, least cost-effective ship since purchase `yieldShips` / `yieldMonths` / `yieldShare` / `yieldEvery`, worn condition, idle cash, record gap, cash in hand before a war room tool is suggested `toolCash`, Viktor's parcel reach `parcelDays` and blacklist line delay `listedDays`, Grace's council advice `pullMin` / `charterShare`, first tip `tipFrom`, stage reminder `remindMonths` / `remindLast`, days of silence after a line `quietDays`, a stage not said again when its moment comes within `againDays`; who leads `leadEvery`; « La route » stage goals `onTime`, `onTimeLeo`, `loadedRun`, `chase`, `ports`, `goods`, `families`, `growTo`, `growToLeo`, months before the next stage opens anyway `wait` (`luck` 1, `basic` 3, `grow` 6), how early the June meeting is said `juneFrom` / `juneFromGrace`, the blacklist `listFrom`; freight falling before « buy » `freightDays` / `freightFall`; off the road `creditShare`, `offDays`, `attemptFrom`; stages in `routeOf`) in `web/js/sim/advisors.js`, their lines (`ADVISOR_LINES`, `SHARED`) and the longest one (`WORDS` 18) in `web/js/data/advisorlines.js`; victories (`VICTORY`: alert steps, reputation level and deed count, the reputation hold `repHoldDays` and its 30 days to get back to 100 `repHoldGrace`, legend record count,
  shadow knife line `shadowOrder` and its hold `shadowHoldDays`, the days before a restarted countdown is told again `retell`) in `web/js/sim/victory.js`, the claim on a rival over its credit limit (`BREAK`: `graceDays` 30 to recover, `virtue` 10 lost by the breaker, `watch` 85 % warning) and the dismantle of a blacklisted company (`DISMANTLE`: `huntDays` 120, `huntPer` +10 % attack odds per pirate ship, `huntMax` ×2) in `web/js/sim/takeover.js`, the Salon naval parade (`SHOW`: ports, notice, reminder `remind`, max ships, `oldYears`, `perAnchor`, `virtueMax`, `prize`, the winners' trust line `trust`, the jury's favourite `fav`, `aiLead`, `aiRepairShare`, the fire ship `fireship`) in `web/js/sim/boatshow.js`, deed and record thresholds (`HONOURS`, incl. a full aid call's weight `aidFull`, « Grand pavois » wins `pavois`, « Le Juste » `handsYears` and its loss `justLoss`, « Partenaires fidèles » `loyal`, « École de la mer » `school`, « Sans tache » `cleanDays` and office level `cleanLevel`, « Corsaire » `repelled`), a record's weight for the legend, the pact and the image (`weight` on `RECORDS`: « Toutes les escales » 2, « Tout l'avenir à bord » 2), the goods of the future « Tout l'avenir à bord » asks for (`HONOURS.future` 6 of 8), the advantages of the honours (`PERKS` in `web/js/sim/perks.js`: L'Armada `freeShips`, L'ami des villes `tenderPay`, Le coup de l'année `golden`, Toutes les escales `portFees`, Tout l'avenir à bord `future`, Main tendue `aidPay`, Sans tache `credit`, Mers propres `virtueCap`, Briseur d'embargo `passDays`, Le fossoyeur `disorder`, and the others in the table of [15](15-victories-honours.md)) and the image value of honours held (`IMAGE`: 2 % × n² of the assets, cap) in `web/js/sim/honours.js` (what counts for a record: a real voyage's hold `solidFill`, a kept ship's days `solidDays`), legend hold `legendHoldDays` in `victory.js`,
  ordinary reputation cap `REP_BASE_CAP`, clean-conduct virtue gain `STANDING`, virtue sources `VIRTUE_SOURCES` and trust vs rivals `TRUST` (base, weight of the reliability gap, step, slip size and cap, memory, small-record prior, target overshoot above the cap, `deed`: target bonus per deed, `answer`: deliveries that give back a doubt) in `core.js`, takeovers (`TAKEOVER`: size 2× the target's net worth, offer +20 to +100 % `offerMin` / `offerMax` / `offerStep`, fee 3 % per try,
  shareholders' vote `odds` (offer, target's reputation `rep` up to `repKnee` 85 and `repTop` above it, and public infamy, buyer's reputation and public infamy, both infamies up to `infamyMax` 100, `cleanFrom` 50: the buyer's reputation above it cancels as much of a blacklisted target's infamy, 90 % cap), 90-day wait after a refusal `waitDays`, AI offer `aiOdds` / `aiOddsMin`,
  `minLevel` 2 (level 3, for buyouts and claims), warning at 80 % of the size, vote 7 days after the offer `voteDays` (owner's pick 2026-12-17), 30-day offer to a human `bidDays`, six-month reprieve odds, AI chance and margin) in `web/js/sim/takeover.js`, the war room « QG stratégique » (`WAR`: money 2 % of the target's
  net worth and floor, trust, virtue, infamy, pawn and lent-ship days, loyalty, wear, effect ×1/×1.5/×2, six months per
  move and target, lever days, leak odds, virtue and fine, defence price and days, `doubt`, `bar`, `order`, `hit` per step,
  computer gap `aiEvery`; `PROOF` per contested or reopened record in `proofs.js`; `MOVES`, `RES`, `ROUTES`, `DEFENCES`; computer players `AI_WAR`,
  `AI_PAYS`; Mafia ties come from the stars, `MAFIA.ties` in `mafia.js`) in `web/js/sim/warroom.js`, the forced sale of a ship
  (`FORCED`: `price` 5, `owner` 0.5, `virtue` 10, `days` 7, `share` 0.2 per `yearDays` 365, `aiOdds` 0.3, `aiKeep` 3; in the vote
  `TAKEOVER.odds.scare` 1.5, `scareMax` 0.3, `scareDays` 365) in `web/js/sim/forcedsale.js`,
  the price of the two other tools (`OWN`: `share` 0.05, `every` 365) in `web/js/sim/owntools.js`, a port to free (`FREE`: `cargoes` 4, `days` 120, `gone` 365,
  `oilDays` 180, `aiVirtue` 8, `tries` 20) in `web/js/sim/freeport.js`, a record to reopen (`REOPEN`: `days` 180, `half` 0.5, `by` 2, `holder` 1, `aiMonths` 5,
  `aiLead` 0.9) in `web/js/sim/reopen.js`, shipper poaching
  (`EXPOSE`, `SCANDAL`, `AI_POACH_CHANCE`) and tip-offs (`TIP_*`) in `web/js/sim/plots.js`,
  the customs bribe (`BRIBE`: envelopes, odds by order of the seas, hunt and stars, bounds, days of memory, search factor,
  price rise, gauge limit, costs of a refusal, virtue) in `web/js/sim/bribe.js`,
  blacklist (`BLACKLIST`: infamy line, warning, shadow bank) in `web/js/sim/shadow.js`, the embargo fine
  (`SANCTION`: share, floor, ceiling, other flags), rewritten papers that remove a ship's embargo stamp (`PAPERS`: share of the ship's value and floor, days, IMO trace odds, fine factor, days held, virtue, `rate`: each gang's going rate, swells, surge odds, length and peak) and the parcel fine at your size (`FINE_SHARE`: shown, red, AI's expected-loss limit) in `web/js/sim/shady.js` and the shadow AI's use of the papers (`AI_PAPERS`) in `web/js/sim/ai.js`, the virtuous AI's deed hunting (`AI_VIRTUOUS`: fleet size, clean cargo from N ships, armed guards' odds) and the AI's equipment by route and age (`AI_GEAR`: protection odds and cash, guards' odds and cash, cachettes, workshop and propeller ages and cash) in `web/js/sim/ai.js`, armed guards per voyage (`GUARDS`: price a day in pirate waters, minimum days, fight defence; owner's pick 2026-12-13) in `web/js/sim/piracy.js`, equipment (`EQUIPMENT`: prices, effects `mods`, future gear `from` dates, the IA's extra XP `steps` and `learn` (× 1.15, owner's pick 2026-12-14), `virtue`, `selfRepair`; owner's picks 2026-12-13) in `web/js/data/equipment.js`, AI leanings (`AI_LEANINGS`,
  `AI_BUILDER_FLEET`, new ships and fleet renewal `AI_RENEW`: virtuous renewal age, cash and electric threshold, orders per
  cash, yard, replacement family) in `web/js/sim/ai.js`, AI play styles (`AI_STYLES`, `AI_STYLE_NEUTRAL`, `AI_STYLE_FIT`:
  debt, borrowing, trade share, new-ship cash, renewal age, options, used listings, size/price/fuel tastes, repairs,
  lay-up, parcels, crew, attack, takeover) and rival misses by difficulty (`AI_MISS`, `AI_LATE_DAYS`) in
  `web/js/data/aistyles.js`, the computer leaders (`LEADER_ROSTER`: company, home port, plans with their odds, the plan never
  drawn, motto) in `web/js/data/leaders.js` and the leaning each plan gives (`PLAN_LEANING`) in `web/js/sim/leaders.js`,
  technology race (`TECH_STEPS`: one a year 2028–2033, owner's pick 2026-12-11 after v0.037's two a year,
  `TECH_YEARLY`, `SELF_REPAIR` (`max` / `fitted`: the nanomachines' ceilings, 95 % on 2033+ ships, 80 % retrofitted), `WARRANTY_DAYS`, `BUILD_OPTIONS`, electric ships `ELECTRIC`: range, price, generator, virtue; future contracts `FUTURE_CONTRACTS`; trust bonuses `TECH_TRUST`, owner's maximums +10 recent fleet and +8 future contracts, never raise them, plus « dernier cri » `latest` / `latestMax`: +1 per ship of this year's step, up to +3, owner's pick 2026-12-11) in `web/js/data/tech.js`, future goods and their routes (`future` on `GOODS`: the month each arrives, one every nine months 2028-01 → 2033-04, owner's pick 2026-12-11; `FUTURE_ROUTES`) in `web/js/data/goods.js`; ship cranes `GEAR_SIZE` (the smallest port size a geared ship loads at)
  in `economy.js`; standing orders (`ORDERS`: captain's fee as a multiple of one veteran sailor's wage, repair thresholds, call
  delays, default limits incl. the search range `search` and the favoured good `favour`; `SEARCH_CHOICES`) in `web/js/sim/orders.js`; bank (`BANK`: low-cash pause, banker warning, overdraft limit,
  seizure notice days, `emptyDays`: days before an empty company over its credit limit goes bankrupt) in `web/js/sim/core.js`; home-port warehouse (`DEPOT`: sizes and build prices, resale share, monthly
  fixed costs, stock fee, insurance and excess, theft / damaged goods / building damage odds and shares) in `web/js/data/depot.js`;
  order of the seas (`ORDER`: start and rest 60, monthly drift, moves (incl. `stamp` and `papers`, grey trade at full weight), `ramp` / `rampParcel` (a company's dark moves weigh n / 12 of its own jobs in 12 months), warning steps, the six slides at 0 / 60 / 100, `world`: the world events that push it 3 points inside Équilibre only, owner's pick 2026-12-15, `jobs`: the special jobs' pay, odds, frequency, opening time, miles of pirate water, shipper reliability, owner's pick 2026-12-22;
  `PREMIUM_REP`, `PREMIUM_SHARE`) and the maritime council (`COUNCIL`: seat, emergency seat `urgent`, yearly measure, notice, length, order points, the seat's own backing `backDays` / `backBoost`,
  inspections, charter and « chasse aux trafics » `hunt` factors; `caught` move) in `web/js/sim/order.js`;
  large-fleet costs past twelve ships (`FLEET`: free ships, step per extra ship) in `web/js/sim/core.js` and the rivals' ship
  limit under them (`AI_OVERHEAD_SHARE`, `AI_OVERHEAD_MAX`) in `web/js/sim/ai.js`; the shareholders' pact (`PACT`:
  `charter` ships and `floor` bank ceiling of year 1, `tiers` ships and ceiling, `goal` per kind and tier, `hold` /
  `holdFrom` / `holdShort` for a company already at 80+, `short` share for an « à la limite » verdict, `repHigh` / `repLow` /
  `repKept`, `missShips` (short) / `brokenShips` (by broken tier) / `missBank` penalties, `brokenTrust`, `makeGood` multiple, `cut` per extra ship, meeting `month`,
  `letters`, `provide` (the March letter on what the meeting will cost), `pickDays`, `buys` attempts per tier for a « rachats »
  promise, `aiSight` share of the size rule at which a computer conqueror asks for attempts) in `web/js/sim/pact.js`, and the bank share outside the pact (`BANK.lend`, shadow lender and old
  saves) in `web/js/sim/core.js`;
  the Seven Seas Trident (`TRIDENT`: dates, `load` share of the hold a delivery needs, `share` of all companies' worth in Leo's and Max's
  prizes, `record` wins, `flags`, `granary`, `promise`, `crate`, `makeover`, `compass` and `compassVirtue`, `trust` and `trustFloor`; the later games: `streak`
  (`load`), `dance` (`age`), `bottle` (`type`, `age`, `condition`, `box`), `cities` (`votes`, `orders`, `size`, `draft`, `near`, `big`, `goods`),
  `light` (`each`, `near`, `far`, `sea`, `hours`, `draft`, `points`, `big`, `trade`), `cargo` (`share`, `ports`, `step`, `low`, `high`, `hit`, `days`),
  `pairs` (`least`, `pass`), `race` (`start`, `courses`, `longer`, `odds`, `storm`, `good`, `bad`, `least`, `delay`, `think`), `call` (`calls`,
  `first`, `every`, `lat`, `around`, `people`, `days`, `share`, `think`, `miss`), `whales` (`pods`, `near`, `slow`, `fast`, `kn`, `road`, `apart`),
  `brief` (`days`, `size`), `paint` (`ships`, `least`, `guesses`, `back`, `left`, `clues`), `ducks` (`each`, `apart`, `weak`, `strong`), `guest`; ships to
  enter: `ships` in `TRIDENT_GAMES`; [19](19-trident.md)) in `web/js/data/trident.js`; what a good summer is worth to a computer company in
  those games (`LEG`, `SUMMER`, `VOTES`, `PIECES` in `web/js/sim/trident/plans.js`; `CREW`, `SIGHTS`, `FAR`, `STRETCH`, `GOOD` in
  `web/js/sim/trident/seaplans.js`); what its prizes are worth to a leader's own victory (`AIM`: `point`, `near`, `most`, `spare`, `star`) in
  `web/js/sim/trident/aims.js`, and the steps of a good summer (`STEPS`) in `web/js/sim/trident/minds.js`.
