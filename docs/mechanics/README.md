# Port d'Attache — mechanics reference (read this first)

This folder maps every game mechanic in the code, what drives it, and what it touches.
It exists so that a new task can start here instead of re-reading 30 simulation modules.

- **Code language**: identifiers, comments and in-game text are French. These docs are in English
  and quote the French identifiers exactly (`changeTrust`, `HOME.family`, `'détention'`…).
- **Source of truth**: the code. Every section names its file(s); constants are quoted as of the
  commit that last touched these docs. When you change a mechanic, update the matching file here
  (and the design notes in the root `CLAUDE.md` if it is a balance lesson).
- **Design rules** (owner's, in `CLAUDE.md`): no hidden crucial risk (rule 1), no forced chores
  (rule 2), no dominant strategy (rule 3), choices not traps (rule 4). Don't balance while building.

## Files

| # | File | Covers | Main code |
|---|---|---|---|
| 01 | [architecture.md](01-architecture.md) | Folder layout, game loop order (hour / day / month), state shape, `ctx`, RNG, saves, notes to the UI, UI and i18n map, tests and tools | `sim/game.js`, `sim/context.js`, `sim/util.js`, `main.js`, `ui/*` |
| 02 | [ports-and-flags.md](02-ports-and-flags.md) | The 66 ports and 51 flags: fields, tables, lists (embargoed, enforcing, shady, strict, image, seasonal); Grands travaux (ports that grow during a game) | `data/ports.js`, `data/sanctions.js`, `data/works.js`, `sim/works.js` |
| 03 | [home-ports.md](03-home-ports.md) | Home port = flag; one perk per port (shadow, financial hub, winter with Arctic premium, family first, grade-A goods, la Mafia, seafaring nation, tender insider, national yard, green city; big version for the weakest), shadow lender, embargo takeover fine, relocation, start ports | `sim/home.js`, `actions.relocate` |
| 04 | [economy-market.md](04-economy-market.md) | Goods, world prices, local prices and stocks, freight cycle, fuel, repairs, ship values, running costs, handling | `sim/economy.js`, `data/goods.js` |
| 05 | [contracts-clients-payments.md](05-contracts-clients-payments.md) | Contract generation and pay formula, golden deals, reservations, shippers (reliability, loyalty, grudges, image), payment resolution and disputes, prospecting | `economy.makeContract`, `sim/clients.js`, `sim/payments.js`, `sim/prospect.js` |
| 06 | [trade-tenders-finance.md](06-trade-tenders-finance.md) | Buying and selling cargo (quantity slider), city tenders (reasons, thanks), bargain and dubious lots, the open-opportunity cap, cargo loans, the home-port warehouse, legacy price floors, intel estimates (best deal, sources, outlets) | `actions.buyCargo/sellCargo`, `sim/trade.js`, `sim/intel.js`, `sim/depot.js` |
| 07 | [ships-crew-equipment.md](07-ships-crew-equipment.md) | 22 ship models, used market, ship auction, new builds and yards (specialties, cancelled orders), technology race (generations, build options, warranty, electric ships, future goods and contracts, trust bonuses), yard surveys every 5 years and the end-of-life refit (certificate of convenience), sale, lay-up, crew levels and XP skills (with the fuel and repair advice), equipment and the Chantier tab (guards per voyage, future equipment) | `data/ships.js`, `data/names.js`, `sim/auction.js`, `sim/yarddeal.js`, `sim/survey.js`, `sim/crew.js`, `sim/advice.js`, `sim/equipment.js`, `data/equipment.js`, `ui/gear.js`, `data/tech.js`, `sim/tech.js` |
| 08 | [voyages-routing-ice.md](08-voyages-routing-ice.md) | Planning a voyage, routing and distance tables, canals, the hourly sailing step, arrival sequence, seasonal ice and the Northern Sea Route, standing orders (regular line, captain at the helm) | `actions.planVoyage`, `sim/routing.js`, `sim/ice.js`, `game.sailHour/arrive`, `sim/orders.js` |
| 09 | [sea-risks.md](09-sea-risks.md) | Incidents, sinking, wear, port-state inspections and detention, insurance, pollution, piracy, coastguard patrols, storms, hurricanes (go around or cross, kept choice per ship), crew brawls between rival ships in port | `sim/incidents.js`, `sim/insurance.js`, `sim/pollution.js`, `sim/piracy.js`, `sim/patrols.js`, `sim/events.js` (weather), `sim/hurricanes.js`, `ui/hurricane.js`, `sim/brawl.js` |
| 10 | [world-events.md](10-world-events.md) | The order of the seas (world gauge, the six rules that slide with it, the maritime council), random world events (oil shocks, refinery crisis, canals, strikes, recession…), ports closed by hurricanes, what each means for the player, the tenders and lots they bring, and disasters that spawn aid contracts | `sim/events.js`, `dark.darkDaily`, `sim/order.js`, `sim/council.js`, `ui/seaorder.js` |
| 11 | [grey-black-trade.md](11-grey-black-trade.md) | Embargo taint and sanctions fines, the always-on transponder, rewritten papers (removing the stamp), discreet parcels and customs, bribes, dark jobs, the Mafia's stars per gang city (contacts, favours, perks) and grudges, seizures, aftermath news, blacklist, the blacklisted company's yearly big job | `sim/shady.js`, `sim/dark.js`, `sim/mafia.js`, `ui/mafia.js`, `ui/mafiastar.js`, `sim/shadow.js`, `sim/bigjob.js`, `data/sanctions.js` |
| 12 | [finance-bank.md](12-finance-bank.md) | Cash, books, debt, credit limit, interest rate, overdraft, bank seizure, bankruptcy, taxes, net worth, shadow lender, head-office costs past twelve ships | `sim/core.js`, `game.checkBank/monthly`, `sim/home.js` (`taxDue`), `actions.borrow/repay`, `ui/fleetcost.js` |
| 13 | [reputation.md](13-reputation.md) | Trust 🤝 and virtue 💚, caps, infamy, every source of gain and loss, who reads what | `sim/core.js` (standing), `sim/trust.js` (trust vs rivals, quarterly report), all callers |
| 14 | [rivalry-takeovers.md](14-rivalry-takeovers.md) | Campaigns against a rival (three fronts, four steps, joint campaign, parry, leak), poaching, intel, tip-off, takeovers by size (2.5× the target's net worth), offer (+20 to +100 %), 3 % fee per try and the shareholders' vote a week later (with its film), bids | `sim/plots.js`, `sim/takeover.js`, `ui/votescene.js` |
| 15 | [victories-honours.md](15-victories-honours.md) | Office levels, deeds, records, misdeeds, the four victories and their alerts, end of game, advisors (one guide per victory path: « La route » in stages, monthly tip) | `sim/victory.js`, `sim/honours.js`, `sim/perks.js`, `data/offices.js`, `sim/advisors.js` |
| 16 | [ai.md](16-ai.md) | How AI companies decide (ship idle loop, daily fleet/treasury, new ships and fleet renewal, leanings, play styles), every AI-only knob | `sim/ai.js`, `data/aistyles.js` + AI branches elsewhere |
| — | [../balance/README.md](../balance/README.md) | Balance simulation: comparing two versions of the game on the same seeds (population, strategies, fleet, victories) | `tools/balance/compare.mjs`, `tools/balance/population.mjs` |
| — | [../balance/experts.md](../balance/experts.md) | Expert players: one per victory, in a player's seat, each trying to win its own path like someone who knows the rules (balance tool, not in CI) | `tools/experts/*.mjs` |
| — | [../code-health.md](../code-health.md) | Code rules: where shared helpers live (formats, storage, save upgrades), what `tools/code-check.mjs` enforces, known debt | `sim/format.js`, `ui/storage.js`, `sim/migrations.js`, `tools/code-check.mjs` |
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
| **Flag** (`company.flag`, from the home port) | tax (monthly), crew wages, new-build subsidy, starting trust/virtue (`rating`), bank `rate`, embargo stance (`ENFORCING`), AI `avoidsEmbargo` |
| **Trust** (`confidence`) | contract `minRep`, shipper `clientRep`, payment dispute odds, arbitration, credit limit, interest rate, cargo-loan LTV and access, prospecting odds, financial-hub discount, reprieve odds; through reputation (the lower of trust and virtue) the buyout odds against you |
| **Virtue** (`virtue`) | reputation victory, image shippers' pay (`imageFactor`), inspection odds in image ports (`inspectVirtueK`) |
| **Infamy** (`company.infamy`, hidden part `secretInfamy` until found out) | caps both scores (`trustCap`/`virtueCap`, public part), blacklist at 80 (public + secret), "Le Juste" deed impossible, takeover inheritance (public part), buyout odds (public part: the target's −1 point each, the buyer's −0.5) |
| **Net worth** (`netWorth`) | campaign price (share of the target's net worth); office level → takeover eligibility, reputation victory level, prospecting; cargo-loan cap; AI embargo-fine ceiling; takeover size test and price; family-first "biggest rival" |
| **Ship condition** | incident rate, sinking, speed, inspection/detention, insurance validity (`SEAWORTHY` 40), ship value, AI repair decisions |
| **Embargo taint** (`ship.taint`) | sanctions fine on arrival in an enforcing port; feeds "Briseur d'embargo" misdeed |
| **Gang trust** (`company.trust[port]`) | opens that gang's board of dark jobs (≥ 2 parcels from that port, shown in three worded levels); shadow home port starts at 2 |
| **Seasonal ice** | contract availability, escort fees, NSR routing, used market (no listings in ice) |
| **World events** | world prices, freight, cycle, ship index, canals, strikes, oil-crisis contract purge |

## Where do I change…? (quick lookup)

| Want to change | Go to |
|---|---|
| A port's goods, draft, terminals, repair yard, fees | `web/js/data/ports.js` (then `npm run build:distances` if coordinates change) |
| A flag's tax / wages / loan rate / rating | `FLAGS` in `web/js/data/ports.js` |
| Home-port perks (lists, discounts, fines) | `HOME` in `web/js/sim/home.js` |
| Which countries are embargoed / enforce / are shady, each shady port's gang | `web/js/data/sanctions.js` |
| Ship names by language, AI company names, trading houses of bargain lots | `web/js/data/names.js` |
| Opportunity frequencies (tenders, bargain and dubious lots, auctions, golden and express deals) and the open cap | `OPPS`, `TENDER`, `TENDER_WHY`, `LOT`, `DUBIOUS` in `sim/trade.js`; `AUCTION` in `sim/auction.js`; `YARD_DEAL` in `sim/yarddeal.js`; `GOLDEN_CHANCE`, `GOLDEN_EXPRESS`, `GOLDEN_LEAD` (golden deals' lead over the port's other contracts) in `sim/economy.js`; event asks (`asks` on `EVENTS`) in `sim/events.js` |
| Freight pay level | `BALLAST`, `BALLAST_HOLD`, `FREIGHT_*`, `CYCLE` in `sim/economy.js` |
| Hurricanes: when a ship chooses, crossing damage and speed, detour shape, captain and rival choice, port closures (warning, days, backlog) | `HURRICANE` in `sim/hurricanes.js`; storm zones `ZONES` in `sim/events.js` |
| Giant ships' cargo and pay (pool of giant-size cargo in the world, prime de grand volume) and the car carrier's side cargo | `GIANT` in `sim/economy.js`; `ROLL_ON_GOODS` in `data/goods.js` |
| Grands travaux (ports that grow: projects per game, notice, list) | `WORKS`, `PROJECTS` in `data/works.js` |
| Trade margins | `SPREAD`, `goodSpread`, `GOODS[].spread` |
| Home-port warehouse (build price, size, monthly costs, risks, insurance) | `DEPOT` in `data/depot.js`, rules in `sim/depot.js` |
| Bank: credit limit, overdraft, seizure notice, low-cash pause | `creditLimit`/`interestRate`/`BANK` in `sim/core.js`, `checkBank` in `sim/game.js`, `LOSS_KINDS` in `main.js` |
| Reputation sources | `VIRTUE_SOURCES`, `STANDING`, `TRUST` (trust vs rivals), caps in `sim/core.js`; per-event deltas at the call sites listed in [13](13-reputation.md) |
| Incident / inspection / sinking rates | `RISK`, `INCIDENT_BASE`, `STRICT_FLAGS`, `IMAGE_PORT_FLAGS` in `sim/incidents.js` |
| Crew brawls in port (daily odds, trust won, days lost, rest between brawls) | `BRAWL` in `sim/brawl.js` |
| Victory thresholds | `VICTORY` in `sim/victory.js`, `HONOURS` in `sim/honours.js` |
| Regions of « Seul maître à bord » (points per voyage by ship size, more than half over 12 months, floor) | `SEA_RULE` in `sim/seas.js`; 8 regions held 6 months: `VICTORY.domRegions`, `domHoldDays`; rivals' aim `AI_SEAS` in `sim/ai.js`; map tint `ui/seamap.js` |
| A region holder's advantages (port dues, golden deals kept 5 days, prospecting) and the ships coming to take a region | `SEA_PERKS`, `holderOf` in `sim/regions.js` (the 16 regions themselves too); `seaThreats` in `sim/seas.js` |
| Advantages of deeds, records and misdeeds | `PERKS` and one function per advantage in `sim/perks.js`; texts `perk` in `sim/honours.js`; table in [15](15-victories-honours.md) |
| Shadow leader's big job (pay, yearly wait, date, customs watch price and odds, the three jobs and their events) | `BIG`, `BIG_KINDS` in `sim/bigjob.js`; events through `closeSuez`, `oilGlut` in `sim/events.js` |
| Order of the seas (what moves it, drift, world events' push, warnings, the six rules that slide) | `ORDER` (`world`: events and step), `PREMIUM_REP`, `PREMIUM_SHARE` in `sim/order.js`; warnings `ORDER_SAY` in `sim/game.js`; table in [10](10-world-events.md) |
| Maritime council (seat, yearly measure, notice, length, effects) | `COUNCIL`, `councilOn`, `charterK` in `sim/order.js`; seat and choice in `sim/council.js` (`MEASURES`), window in `ui/council.js` |
| Head-office costs past twelve ships (free ships, step), and the rivals' fleet limit | `FLEET` in `sim/core.js`; `AI_OVERHEAD_SHARE`, `AI_OVERHEAD_MAX`, `shipLimit` in `sim/ai.js`; screens in `ui/fleetcost.js` |
| Advisors: stage, moment and monthly-tip thresholds | `ADVISE` in `sim/advisors.js` (stages: `routeOf`; moments: `stepsOf`) |
| Standing orders (gates, captain's fee, repair thresholds, call delays) | `ORDERS`, `canLine`, `canCaptain` in `sim/orders.js` |
| AI behaviour | `sim/ai.js` (+ `aiTakeover` in takeover.js, `aiPlots` in plots.js, dark-job AI in dark.js); play styles `AI_STYLES` in `data/aistyles.js`, fleet renewal `AI_RENEW` in `sim/ai.js` |
| Player-facing text | French string in code + English entry in `web/js/i18n/en.js`, then `node tools/i18n-check.mjs` (fails on any French left in English, glued fragments included) and `node tools/i18n-screens.mjs` (same, on the real screens) |

## Glossary (French identifiers)

| Code | Meaning |
|---|---|
| `confidence` / `virtue` / `reputation` | trust / virtue / min of the two |
| `mafia[port]` | the gang's star for this company, ★1–★4, and its mission counters `p` (not reputation!); `favours`, `mafiaLoans`: favours found and loans out (`sim/mafia.js`); ships carry `envelope`, `hideout`, `contacted` |
| `trust[port]` | old gangs' trust, read once by `mafiaFromTrust` to convert a save |
| `darkBoard[port]`, `darkOfferAt[slot]` | the jobs on each gang's board for this company; when a job was last taken from a slot (`port` or `port:sanction`) |
| `infamy`, `secretInfamy`, `blacklisted`, `crossed` | dark-job stain (public, secret file), international blacklist, has done a dark job |
| `taint` | embargo mark on a ship (365 days) |
| `contraband` / `dark` | discreet parcel on board / full dark cargo on board |
| `busyWhat` | port activity: `chargement`, `déchargement`, `réparation`, `détention`, `saisie`, `retenue`, `otages`, `confisqué`, `recrutement`, `réarmement`, `installation`, `démarchage`, `inspection` / `refonte` (yard survey, end-of-life refit; older saves' `visite` is renamed by `fillDefaults`), `papiers réécrits` (rewritten papers), `convalescence` (crew recovering after a lost brawl, `sim/brawl.js`) |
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
