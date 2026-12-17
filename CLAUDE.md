# Port d'Attache — design rules for this project

**Start here:** `docs/mechanics/README.md` maps every game mechanic, its code, its constants and how
the systems connect. Read the relevant file there before exploring the code.

**Docs in the same PR (owner's rule):** a PR that changes a mechanic, a constant, where something sits in the
UI (a button, tab or panel that moves), or adds a code file updates the matching `docs/mechanics/` file in that
same PR, or says in the PR body why none is needed (PR template checkbox). At release, the bundle thread checks
every included PR for this and fixes small gaps in the bundle.

**Changelog (owner's rule):** every release bundle adds its entry to `docs/changelog.md`: what is new and every bug
fix (symptom for the player, cause, guard against a repeat).

This is a **management game**. Balance and player agency come before realism.
Every design or balancing choice must be checked against these rules (set by the
project owner):

1. **No hidden crucial risks.** The player must never suffer a *major setback*
   (losing a ship, an uninsured loss, a detention, a seizure, a large fine or
   claim) from a risk they could not know about. Such risks must be visible
   *before* the decision that exposes the player to it: show the probability
   or level, the consequence, and how to avoid it. Small speed bumps from time
   to time (a short breakdown, a minor delay) are fine without warning.
   Critical information scattered across ships and ports is gathered in the
   **important notifications** panel.
2. **No forced chores.** Don't make the player do things they don't want to
   do. When the game imposes a consequence, offer a choice in how to face it
   (e.g. a detained ship can be repaired or sold on the spot).
3. **No dominant strategy.** Several strategies must stay viable (small
   flexible ships, bulk, tankers, containers, giants, old cheap ships vs new
   ones, contracts vs trading, different home ports), with none clearly
   championing the others. Context-dependent opportunities are good: a strategy
   may shine in a given market phase or region, as long as no option is always
   the most efficient play.
4. **Choices, not traps.** Options that look attractive must carry visible
   trade-offs (cheap old ship = more incidents, more repairs, inspections).

## Balance

Do **not** balance while features are being built: balancing something that
new features will unbalance is wasted work, and the features themselves will
be the tuning tools. During development, only check correctness (no crash, no
NaN, the simulation runs, saves load). Balance is tested and tuned once, at the
end, with the tools below.
Intended strengths to preserve: general cargo ships (small, flexible holds)
will be the best tools for grey and black trade.

Feature order agreed with the owner: 50 ports → pollution → grey/black trade
→ equipment → piracy (simple: defence vs boarders → result) → full balance pass.

### Balance tools (final pass only — not run in CI)

- **Comparing versions** (what a change does to players): `node tools/balance/compare.mjs --ref main=origin/main
  --ref pr=origin/<branch> --suite full` runs population, strategies, fleet and victories on the same seeds for
  each version and writes a side-by-side report. Process, metrics and how to read them: `docs/balance/README.md`;
  past reports in `docs/balance/reports/`.
- **Expert players** (what someone who knows the rules gets out of each path): `node tools/experts/play.mjs --path
  domination|reputation|legend|shadow|all --seed N`, one expert per victory in a player's seat (`docs/balance/experts.md`).
- `node tests/fleet.test.mjs` — every ship model profitable in a normal market.
- `node tests/strategies.test.mjs` — no strategy dominates across seeds; each
  one wins in some markets.
- `node tests/sim.test.mjs 3 12345` and a 10-year run — no NaN, AI neither
  runaway nor bankrupt (takeovers are counted apart).
- `node tests/victories.test.mjs 13 1,2,…` — AI-only games (one company per leaning) stopped at the first
  victory: when it comes and which path wins (target below).
- Tuning knobs: `BALLAST` / `BALLAST_HOLD` / `FREIGHT_*`, `SPREAD` (trade
  margins), `CYCLE` (freight cycle amplitude), `AGING` (used-ship depreciation,
  ageing costs), `AI_FLEET` (AI fleet cap) in `web/js/sim/economy.js` (all
  mirrored in `TUNING` for test sweeps); `RISK` and rates in
  `web/js/sim/incidents.js`; pirates (`PIRACY`: reputation defence `repFrom` / `repDef`, pirate wave event, recession and drought boosts; dormant zones' `wake` order in `PIRACY_ZONES`) in `web/js/sim/piracy.js`; crew brawls between rival ships in port (`BRAWL`: daily odds per shared port, trust won, days lost, rest between brawls; owner's pick 2026-12-14) in `web/js/sim/brawl.js`; fragile coasts (`FRAGILE`: clean-up factor, virtue loss, hull-ban days; `fragile` on 12 ports) in
  `web/js/sim/pollution.js`, outside tanker's spill `OUTSIDE_SPILL` (about one every four years) and the sanctions lift on Iran and Venezuela when order prevails (`EMBARGO_LIFT`: gauge, months, return line, notice) in `web/js/sim/events.js`; flag `tax` / `crew` in `web/js/data/ports.js`;
  shippers (`RESERVE_*`, `DENOUNCE_HIT`, `AI_DENOUNCE`, `GRUDGE_DAYS`, `GRATITUDE`, emergency contract abandon `ABANDON`: penalty share of pay, trust, shipper's refusal days,
  `clientDemand`) in `web/js/sim/clients.js`; shipper poaching (`EXPOSE`, `SCANDAL`, price, `AI_POACH_CHANCE`) in `web/js/sim/plots.js`;
  per-goods trade spread `goodSpread`, `GOLDEN_CHANCE`, express golden deals `GOLDEN_EXPRESS` and the golden deal's lead over the port's other contracts
  `GOLDEN_LEAD` (priced +50 %, shown gold at +25 % for the viewing ship, owner's pick 2026-12-12), giant ships' cargo pool and
  prime de grand volume `GIANT` (owner's pick 2026-12-11) in `economy.js`, the car carrier's side cargo `ROLL_ON_GOODS` in `data/goods.js`; ports that grow (« Grands travaux », owner's pick 2026-12-11: `WORKS` count, lead, notice, end, and the 25 `PROJECTS`) in `web/js/data/works.js`; crew skill
  effects, `XP_STEPS`, `FAST_REPAIR_HOURS` (Entretien rank 3), `TALK` (Beaux parleurs), `STOWAGE` (Logisticiens) and `FIGHTERS` (Combattants) in `web/js/sim/crew.js`, crew fuel and repair advice
  (`ADVICE`: reach, trend, "better elsewhere" margin, yards listed) in `web/js/sim/advice.js` with `FUEL_STEPS` in `economy.js`, crew levels (`CREW_LEVELS`: wage, safety, `fight`, the free fourth
  level unlocked by the Vieux briscards skill) in `web/js/data/ships.js`; yard surveys (`SURVEY`: every 5 years, early window,
  one reminder `remind` and the automation's yard trip `sail`, price shares by age, end-of-life refit, grace before the first date, certificate of convenience price, virtue and
  odds) in `web/js/data/ships.js`, AI refit-or-scrap ratio `AI_REFIT_MAX` in `web/js/sim/ai.js`; hurricanes (`HURRICANE`: force that
  makes a ship choose, hours looked ahead, crossing speed, hull and cargo hit per force step, worn-hull factor, detour weight
  and rejoin, longest wait, captain's day value, the Gambler's discount, port closure distance, warning, days per force and
  backlog; owner's pick 2026-12-14) in `web/js/sim/hurricanes.js`, storm zones `ZONES` in `web/js/sim/events.js`; ice (`ICE`: announcement delay,
  ice-class extension, icebreaker escort fees, end-of-season contract premium,
  Northern Sea Route safety horizon) in `web/js/sim/ice.js`, seasonal windows (`ice` on
  ports in `web/js/data/ports.js`, `ICE_PASSAGES`), Arctic fee `CANAL_FEE.nsr` in `economy.js`;
  dark jobs and pro bono (the VIP passenger and the Mafia vendetta `VIP`: customs factor and floor, days held, vendetta length, blood price, blast share, AI pay; `DARK` incl. `board` days a job stays on a gang's shared board, `homeCooldown` for the private board at a shadow home and `rivalry`, the pay cut while two companies are ★3+ with a gang, `DARK_KINDS` pay/infamy/star `lv`/customs weight `detect`, closed destinations once blacklisted (`BACK_DOORS`: migrants' landing ports; `DROP`: drugs dropped off the closed port, coast guard × `risk`), sanctioned cargo `SANCTION`: goods, pay × an ordinary freight, infamy, share of a dark job's order move, customs weight `detect`, star per good `lv`; `CHARITY`) in `web/js/sim/dark.js`,
  the Mafia's stars per gang city (`MAFIA`: `ladder` missions per star, shadow-home star, board star, contacts wait / odds /
  tier draws / days kept, loan share / bounds / days / rate / late and never odds, envelope pay / days to bring back, hideout
  days / pay a day / raid odds by discretion, ★2 papers discount, campaign `ties` per star and cap, AI odds) in `web/js/sim/mafia.js`,
  the blacklisted company's yearly big job (`BIG`: yearly wait, re-offer days, pay 10–16 M$, date lead, infamy, customs watch
  share and odds, order move, AI cash and dump; `BIG_KINDS`: ships, destinations, event lengths) in `web/js/sim/bigjob.js`,
  infamy reputation cap `repCap` in `web/js/sim/core.js`; city tenders (`TENDER`: frequency, premium as a multiple of
  the good's natural spread with a floor and a cap, quantity, duration; reasons and thanks `TENDER_WHY`), bargain lots
  (`LOT`: the reverse, a small discounted lot from a named trading house, trust per purchase), dubious lots (`DUBIOUS`:
  gang lots in shady ports, rewritten-papers surcharge, customs odds and penalty), the cap on open opportunities
  (`OPPS`, world news: tenders, lots, dubious lots, auction, aid) and cargo financing (`FINANCE`: share lent and rate per port profile, destination bonus, track record,
  60-day term, late and early-repayment fees, exposure cap = half the net worth) in `web/js/sim/trade.js`; ship auctions (`AUCTION`: frequency, starting
  price, step, bidders' ceilings) in `web/js/sim/auction.js`; yard specialties (`YARDS`: `free` option, Busan `sooner` / `soonerTypes`,
  Singapour `fullTank`, Rotterdam `wear`, owner's picks 2026-12-12) in `web/js/sim/actions.js` and cancelled yard orders (`YARD_DEAL`:
  frequency, days on sale, build days, cut, half built, extra option, rival odds; `AI_YARD_DEAL` cash in `ai.js`) in `web/js/sim/yarddeal.js`; event asks (`asks` on `EVENTS`: tenders or lots a shortage or
  surplus opens) in `web/js/sim/events.js`; virtue for a city in need `VIRTUE_SOURCES.tenderNeed` in `core.js`; AI opportunity
  cost of cash locked in cargo `AI_CAPITAL_COST` and the largest possible embargo fine it accepts `EMBARGO_FINE_MAX`
  (share of net worth) in `web/js/sim/ai.js`; prospecting for shippers (`PROSPECT`: duration,
  odds per port size / reputation / loyalty / office / negotiation skill, lead share and range, pay) in
  `web/js/sim/prospect.js`; advisors (`ADVISE`: Max's months before the end, Grace's trust and virtue, hold months, monthly-tip thresholds: why trust or virtue fell `fallMin` / `fallEvery`, empty share, one-way ships left out `oneWay`, least cost-effective ship since purchase `yieldShips` / `yieldMonths` / `yieldShare` / `yieldEvery`, worn condition, idle cash, record gap, Viktor's parcel reach `parcelDays` and blacklist line delay `listedDays`, Grace's council advice `pullMin` / `charterShare`, first tip `tipFrom`, stage reminder `remindMonths`; « La route » stage goals `loaded`, `loadedMin`, `earners`, `images`, `growLevel`, `records`; stages in `routeOf`) in `web/js/sim/advisors.js`; victories (`VICTORY`: alert steps, reputation level and deed count, legend record count,
  shadow knife line `shadowOrder` and its hold `shadowHoldDays`, sole master's regions `domRegions` and hold `domHoldDays`) in `web/js/sim/victory.js`, the regions' points and holder rule
  (`SEA_RULE`: block days, blocks, hold fill, floor, deadweight steps, kinds of voyage) in `web/js/sim/seas.js`, the holder's advantages in
  its region's ports (`SEA_PERKS`: port dues cut, days a second-roll golden deal is kept for the holder, prospecting points;
  owner's pick 2026-12-16) in `web/js/sim/regions.js`, and the rivals' aim
  at regions (`AI_SEAS`: tilt, spare regions, home threat, safe share) in `web/js/sim/ai.js`, deed and record thresholds (`HONOURS`, incl. « Le Juste » `handsYears` and its loss `justLoss`) and the image value of honours held (`IMAGE`: 2 % × n² of the assets, cap) in `web/js/sim/honours.js` (with the solid part of records: `solidFill`, `solidDays`, `stealShare`), legend hold `legendHoldDays` in `victory.js`,
  ordinary reputation cap `REP_BASE_CAP`, clean-conduct virtue gain `STANDING`, virtue sources `VIRTUE_SOURCES` and trust vs rivals `TRUST` (base, weight of the reliability gap, step, slip size and cap, memory, small-record prior, target overshoot above the cap, `deed`: target bonus per deed) in `core.js`, takeovers (`TAKEOVER`: size 2.5× the target's net worth, offer +20 to +100 % `offerMin` / `offerMax` / `offerStep`, fee 3 % per try,
  shareholders' vote `odds` (offer, target's reputation and public infamy, buyer's reputation and public infamy, 90 % cap), 90-day wait after a refusal `waitDays`, AI offer `aiOdds` / `aiOddsMin`,
  level 5, one a year, warning at 80 % of the size, vote 7 days after the offer `voteDays` (owner's pick 2026-12-17), 30-day offer to a human `bidDays`, six-month reprieve odds, AI chance and margin) in `web/js/sim/takeover.js`, campaigns against a rival (`CAMPAIGN`:
  60 days, steps with price share of the target's net worth, virtue, leak, hits, scandal; impact ×1.4–2.6 of the price, joint ×2.5,
  image points, scandal fine, partner cash, AI joint threshold, invitation days; Mafia ties come from the stars, `MAFIA.ties` in `mafia.js`; `FRONTS`; `AI_ATTACK_CHANCE`) in `web/js/sim/plots.js`,
  blacklist (`BLACKLIST`: infamy line, warning, shadow bank) in `web/js/sim/shadow.js`, rewritten papers that
  remove a ship's embargo stamp (`PAPERS`: price share and floor, days, IMO trace odds, fine factor, hold, virtue) and the parcel fine at your size (`FINE_SHARE`: shown, red, AI's expected-loss limit) in `web/js/sim/shady.js` and the shadow AI's use of the papers (`AI_PAPERS`) in `web/js/sim/ai.js`, the virtuous AI's deed hunting (`AI_VIRTUOUS`: fleet size, clean cargo from N ships, armed guards' odds) and the AI's equipment by route and age (`AI_GEAR`: protection odds and cash, guards' odds and cash, cachettes, workshop and propeller ages and cash) in `web/js/sim/ai.js`, armed guards per voyage (`GUARDS`: price a day in pirate waters, minimum days, fight defence; owner's pick 2026-12-13) in `web/js/sim/piracy.js`, equipment (`EQUIPMENT`: prices, effects `mods`, future gear `from` dates, the IA's extra XP `steps` and `learn` (× 1.15, owner's pick 2026-12-14), `virtue`, `selfRepair`; owner's picks 2026-12-13) in `web/js/data/equipment.js`, AI leanings (`AI_LEANINGS`,
  `AI_BUILDER_FLEET`, new ships and fleet renewal `AI_RENEW`: virtuous renewal age, cash and electric threshold, orders per
  cash, yard, replacement family) in `web/js/sim/ai.js`, AI play styles (`AI_STYLES`, `AI_STYLE_NEUTRAL`, `AI_STYLE_FIT`:
  debt, borrowing, trade share, new-ship cash, renewal age, options, used listings, size/price/fuel tastes, repairs,
  lay-up, parcels, crew, attack, parry, takeover) and rival misses by difficulty (`AI_MISS`, `AI_LATE_DAYS`) in
  `web/js/data/aistyles.js`, attack ceiling `AI_ATTACK_MAX` in `plots.js`; technology race (`TECH_STEPS`: one a year 2028–2033, owner's pick 2026-12-11 after v0.037's two a year,
  `TECH_YEARLY`, `SELF_REPAIR` (`fitted`: the nanomachines retrofit's ceiling), `WARRANTY_DAYS`, `BUILD_OPTIONS`, electric ships `ELECTRIC`: range, price, generator, virtue; future contracts `FUTURE_CONTRACTS`; trust bonuses `TECH_TRUST`, owner's maximums +10 recent fleet and +8 future contracts, never raise them, plus « dernier cri » `latest` / `latestMax`: +1 per ship of this year's step, up to +3, owner's pick 2026-12-11) in `web/js/data/tech.js`, future goods and their routes (`future` on `GOODS`: the month each arrives, one every nine months 2028-01 → 2033-04, owner's pick 2026-12-11; `FUTURE_ROUTES`) in `web/js/data/goods.js`; ship cranes `GEAR_SIZE` (the smallest port size a geared ship loads at)
  in `economy.js`; standing orders (`ORDERS`: captain's fee as a multiple of one veteran sailor's wage, repair thresholds, call
  delays, default limits) in `web/js/sim/orders.js`; bank (`BANK`: low-cash pause, banker warning, overdraft limit,
  seizure notice days) in `web/js/sim/core.js`; home-port warehouse (`DEPOT`: sizes and build prices, resale share, monthly
  fixed costs, stock fee, insurance and excess, theft / damaged goods / building damage odds and shares) in `web/js/data/depot.js`;
  order of the seas (`ORDER`: start and rest 60, monthly drift, moves, `ramp` / `rampParcel` (a company's dark moves weigh n / 12 of its own jobs in 12 months), warning steps, the six slides at 0 / 60 / 100, `world`: the world events that push it 3 points inside Équilibre only, owner's pick 2026-12-15;
  `PREMIUM_REP`, `PREMIUM_SHARE`) and the maritime council (`COUNCIL`: seat, emergency seat `urgent`, yearly measure, notice, length, order points,
  inspections, charter and « chasse aux trafics » `hunt` factors; `caught` move) in `web/js/sim/order.js`;
  head-office costs past twelve ships (`FLEET`: free ships, step per extra ship) in `web/js/sim/core.js` and the rivals' ship
  limit under them (`AI_OVERHEAD_SHARE`, `AI_OVERHEAD_MAX`) in `web/js/sim/ai.js`.
- Lessons (trade): AI trade estimates must use the price expected on arrival
  (`quoteTradeAt`), or the "best outlet" is a port whose price is momentarily high and
  margins melt (the player's screens show today's price with its usual swing; only a Vieux briscards crew at rank 3
  feels the trend, ▲ ■ ▼, owner's pick 2026-12-02: `quoteSellNow`, `sellTrend`, `TREND_STEP` in `sim/trade.js`); a global `SPREAD` rise mostly helps bulk (widest spreads), so spreads
  are compressed per goods, with liquid bulk kept narrow (huge volumes).
- Lesson (trade, owner's playtest 2026-12-01): cargo sold in the port where it was loaded is bought back at no more than
  it cost (no tender, no honours, no lender credit; owner's pick: a mistake stays undoable). Reselling on the spot
  paid without risk: bargain lots, dubious lots in their own shady port, the family-first discount, and tenders in a
  port that also exports the good. Any new discount at purchase must stay behind this cap. A lot's trust comes once
  per company, not per click.
- Lesson (trade, owner's playtest): plain arbitrage between exporters and importers barely pays at a realistic
  budget, outside embargoed countries. Trade lives on city tenders (fixed price, first come first served, rival
  commitments announced with their ETA) and cargo loans that let a small company fill a hold. No guaranteed
  price: trading keeps its risk. A tender's free quantity subtracts every other ship's commitment (own fleet
  included), and a ship commits as soon as its departure is planned, or several ships chase the same lot.
  A tender premium must follow each good's natural spread (`GOODS.spread`): a flat 10–26 % made dear goods
  (machines, manufactured goods) a fortune for small general cargo ships, which then won 8 of 16 strategy markets
  while bulk won none. Leverage needs a cap (total cargo loans ≤ half the net worth) and the AI must charge itself the opportunity cost of
  cash locked in cargo (`AI_CAPITAL_COST`), or it trades instead of buying ships: fleets stall, a few AIs
  become near-zero zombies and the richest snowball. Compare variants on the same seeds: any change to the
  random stream reshuffles single-seed results.
- Lessons (AI, balance pass after tenders and financing): every AI decision that can touch an embargoed port must
  check `avoidsEmbargo` and price `embargoCost`, including "sell here or carry the goods elsewhere" for cargo already
  on board. That branch once ignored it, and enforcing-flag AIs (US, NL, GR) detoured to Iran and Russia for a better
  price, then paid fines of up to 12 M$: it hid half the growth and caused the only bankruptcy. A possible fine larger
  than `EMBARGO_FINE_MAX` × net worth is refused. Laid-up ships must come back when freight recovers, even for a
  company with little cash (reactivation needs only its cost plus a small buffer), and a ship laid up for over a year
  is sold while the company is in debt, or small fleets die at the quay.
- Victories (owner's design, "civilization approach"): the time limit still decides if nobody wins.
  Owner's rules for balancing them (2026-12-07): simplify while balancing (remove a rule or move an existing number,
  and say what the player has to learn), and never slow a victory with waiting time (a longer hold, a longer gap
  between buyouts: "the player just has to hold, the gameplay becomes very passive"); a slower path must give the
  leader more to do.
  Sole master on board (« Maître des mers », owner's pick 2026-12-15 after his playtest: « grinding sole master is not
  fun », the net-worth steps of 2026-12-04 scaled with size, so the first company at level 5 bought the smallest rival
  and nobody could catch up): hold 8 of the 16 regions of the home-port picker at once, then keep them 6 months, everyone
  warned when the clock starts, restarted under 8 (`sim/seas.js`, mechanics doc 15). A region belongs to the company with
  more than half of its points over 12 months (12 points at least in all); a paid laden voyage (hold half full) scores in
  its load and delivery regions, 1 to 5 points by deadweight (owner's ask: a size compromise, neither "only giants" nor
  "only small ships"); dark jobs and parcels score nothing. Buyouts are an optional shortcut; every rival ruined or
  bought still wins at once; blacklisted rivals not counted for that), the most respected (reputation 100: ordinary gains stop at 95,
  each of the first five of eight deeds raises the cap by one; level 3 (owner's pick 2026-12-10, level 4 asked for the
  sole master's 100 M$); then held six months without falling below 95,
  so rivals warned at 75–90 % have a window to strike), legendary (hold 5 of 8 exclusive records for 6 months;
  numbered records can be broken; owner's pick 2026-12-06: records are never blocked, but one held "on paper" (half-empty
  or losing voyages, ships kept under 3 months) is taken back by a rival who does better for real, from half the bar,
  "complete" ones included; owner's pick 2026-11-29: records you go after,
  not ones that grow with fleet size: city tenders won, best single-voyage profit, laden ice-port voyages replaced the
  30-day tonnage, total tonnage and crew experience records), shadow fleet (owner's pick 2026-12-09, « just waiting
  for 7 years, that's not real fun »: on the international blacklist and « de la famille » (★4) with a gang of every
  embargoed country (owner's pick 2026-12-10, it replaced « a dark job per country »), the order of the seas falls to 10
  and holds there 6 months (owner's pick 2026-12-10, « leaves room for players to react, tension »: one world clock,
  everyone warned, restarts above 10); the eligible company that pulled it down the most over 12 months wins, `pullOf` in
  `sim/order.js`; no ship count). Everyone sees everyone's progress (one medal
  per victory under the side rail, opening that path's page) and is warned at 75 % and 90 % (rule 1). Deeds are badges, records are trophies on the office shelf
  (award scene), misdeeds are grim proofs on a dark side table; a blacklisted company's office turns ostentatious
  (night outside, velvet, chandelier, gold bust, full safe: `paintOffice` option `shadow` in `ui/officepx.js`). The office is
  the Office panel's background on every tab, in the ships' fine pixel style (owner's pick): level on a brass plate, clickable jukebox, the
  figures on a paper sheet that slides over the room (`ui/officeroom.js`). Each level has its own view and furniture (owner's
  picks): rain on the quay, a fishing harbour at dawn, the harbour mouth at sunset, skyscrapers and the sea from a
  mahogany-and-blue-velvet floor (windows only, no paintings), above the clouds in white and black marble (no wood).
  Trophies, deeds and misdeeds are painted smooth at screen resolution on their own layer so they stand out on purpose (`hi`
  output of `paintOffice`, options `S`, `smooth`). The Office opens wide (owner's pick, `--panel-room-w`): each level spreads
  out (`WIDE` in `officepx.js`), deeds lie as small medals in a sloped vitrine at the room's scale, each case has a small
  plaque (Hauts faits, Trophées, Méfaits) and hovering any honour shows it large on a paper card; a narrow panel keeps the
  320-pixel room. Office levels are sticky (company maturity) and gate
  takeovers (they open at level 5) and the reputation victory.
- Takeovers, the size rule (owner's pick 2026-12-01, kept as built 2026-12-04 after two measured builds; the share
  slices before it were judged "too complicated and too central, you have to care about who buys who"; mechanics
  doc 14): one move, once the buyer's net worth (assets + image of the honours held, owner's pick 2026-12-09) is 2.5 times
  the target's; from office level 5, one successful buyout a year. Shareholders' vote (owner's design 2026-12-17, « we
  need to nerf the buying of competitors », « why would shareholders sell you if you just offer the value they hold? »,
  « high infamy is like almost impossible to buy out »): the buyer offers +20 to +100 % above net worth (paid from net
  cash = cash − debt − cargo loans, never borrowed, only on success), every try costs 3 % of the target's net worth
  (lost either way), the odds are shown before the try (+8 points per 10 % of offer, −0.3 per point of the target's
  reputation, −1 per point of its public infamy, buyer's reputation −10 to +10, −0.5 per point of its public infamy,
  0 to 90 %), and after a refusal no new offer to those shareholders for 3 months; AIs use the same rule. The shareholders
  meet and vote a week after the offer (owner's pick 2026-12-17, « so the player has to wait a bit »: one waiting offer per
  buyer, it must still hold that day or it falls with its fee, a film for the human side, `ui/votescene.js`). A human
  target gets a 30-day offer with the odds frozen, can ask for six months (odds from trust) or sell at once, and is
  warned when a rival reaches 80 % of the size, then when it can buy (with its best odds). A bought company's region
  points stay as nobody's until they leave the twelve months (no overnight region swing). The blacklist
  takes a company out of the takeover game both ways (not bought, buys nobody, not counted for sole master, still
  ruinable): no special shadow rule, which is what made the other paths bounce. Its only road to domination is ruin,
  (a bankruptcy is credited to the rival that spent the most attacking it within the year, at least `HONOURS.ruin` of
  its highest net worth that year). The gravedigger misdeed no longer counts ruins (owner's pick 2026-12-08, they almost
  never happened): it goes to the most money made to lose by campaigns, at least `HONOURS.dealt` (50 M$). Among AIs only conquerors buy.
  Lessons: a price to save in cash while the target grows is never reached (0 of 16); a rule where every company
  buys removes the other paths' only contenders; a pariah priced like the others is the cheapest buy.
- Reputation (owner's design): two scores, to make the reputation victory harder. Trust 🤝 (`confidence`): you can be
  counted on — the whole economy reads it (premium contracts, shippers' requirements, disputes, credit, cargo loans,
  prospecting, through reputation the buyout odds against you): on-time deliveries, golden deals and city tenders served, new ports; late or damaged
  cargo, detentions, running dry, abandoned contracts, wrecks, lost disputes, hijacks. Trust vs rivals (owner's choice): an on-time delivery
  no longer adds a fixed amount (gains grew with the fleet, every honest company hit 95 in 18 months); it pulls trust
  toward a target = 82 + 300 × (own reliability − market reliability) + bonuses (it may sit up to 5 above the cap, so
  trust really reaches the cap), reliability = 1 − slips / deliveries over about ten months. A quarterly report (Office → Compagnie) shows who gained shippers' trust, and each company's virtue with the cause that weighed most. Alone it
  keeps everyone under ~90: new-ship and "future" contract bonuses (`techTrustBonuses`, `TECH_TRUST` in `sim/tech.js`) feed it through `trustTargetBonuses` in `sim/trust.js`, and so does each of the first five deeds (+3 on the target, `TRUST.deed`, owner's pick 2026-12-07: without it an all-in honest company never won, 0 of 28). Virtue 💚 (`virtue`): the
  greater good, or at least the press image ("you cannot win just by being efficient") — emergency aid, reporting
  dishonest shippers, useful goods (cereals, coffee and cacao, fruit and meat, wood), golden deals and tenders on cargo
  neither fossil nor polluting, slow steaming (bonus shown under the speed slider), a slow monthly gain for clean
  conduct and, below 50, forgetting; oil spills, smuggling, embargo fines, bribes, dark jobs, dirty tricks and scandals
  lower it. Reputation = the lower of the two; it judges the reputation victory and, from 90, the trusted carrier pay (and shows as ★ next to the cash,
  the limiting score in red). Infamy caps both scores (the price of dark jobs). A smear campaign hits both.
  Buffs for the most respected (owner's picks 2026-12-10): moral credit, each deed held forgives one late or damaged
  delivery a year (penalty kept, no trust loss, no slip: `MORAL` in `honours.js`); trusted carrier, at reputation 90 every
  shipper pays 5 % more, fixed at signing (`TRUSTED`, `trustedK`, `shipperK` in `clients.js`, read by every pay estimate).
  Virtue does reach the economy through a few image-minded actors only: six customers (`CLIENTS.image`, one of
  them an oil major polishing its window) pay from −6 % at virtue 0 to +12 % at 100 (`IMAGE_PAY` in `clients.js`,
  shown on the contract, fixed at signing), and image-minded ports (`IMAGE_PORT_FLAGS`: NL, DE, FR, CA, AU, SG, JP)
  scale the chance of inspecting a worn ship from ×1.3 at virtue 0 to ×0.6 at 100 (`INSPECT_VIRTUE` in
  `incidents.js`, shown in the departure risks); detention once inspected still depends only on the ship.
  Carrying oil (crude, refined) costs virtue on every loaded departure (`VIRTUE_SOURCES.oil`, once per cargo, so the hit and its harp come as the ship sails), so an oil fleet cannot win the
  reputation victory; and a world event, the global refinery crisis (weight 1.5 in `EVENTS`, about one every 18 months,
  2 to 4 weeks: `OIL_CRISIS` in `events.js`), removes every oil contract and tender outside embargoed countries
  (signed contracts honoured), announced with its end date in the news, the important notifications and the tankers'
  Contracts tab. Owner's call to make tankers less of a safe default (they led the strategy test in every run).
  `company.trust` is something else: the gangs' trust, port by port (`dark.js`). Knobs: `STANDING`, `VIRTUE_SOURCES`
  in `core.js`; `FOSSIL_GOODS`, `USEFUL_GOODS` in `data/goods.js`.
- Home port bonuses (owner's design, to help the least played victories; `HOME` in `web/js/sim/home.js`): a shadow port
  (smugglers' port of an embargoed country: Bandar Abbas, Puerto La Cruz, Novorossiysk, Nampo) has gang trust from day
  one (its board posts weekly), home customs × 0.3, a late dark job at home without grudge, and up to 3 parcels on offer; a financial hub
  (the 8 size-5 ports) cuts takeover prices by 0 % at trust 50 up to 25 % at trust 100. Shown on the home-port picker,
  Office → Company and the relocation list; AI leanings follow the home port (shadow port → shadow AI, hub → conqueror, green city → virtuous, national yard → builder).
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
  alternative (Office → Finances): `SHADOW_LENDER` rate (8 %) while 2 discreet parcels are delivered every 6 months,
  else the bank rate until the quota is caught up (alert 45 days ahead; the shadow AI opts in). "Family first" ports
  (Buenos Aires, Luanda, Lagos, Cartagena, Veracruz, Arzew, Durban, Richards Bay, Djibouti: the flags that lost on every
  axis) always hold a reserved contract fitting the home company's free ship (`familyContract`, made as soon as the ship
  is free there), never offer anything to its biggest competitor by net worth (no contract, no prospecting, shown on
  its screens), and sell goods 5 % cheaper to the home company.
  Map: a ring in each company's colour around its home port, and a house pin over yours.
- Campaigns against a rival (owner's pick 2026-12-07, mechanics doc 14: one campaign per rival, fronts ships / customers /
  image, steps 0.5 / 1 / 2 % of the target's net worth, the target loses about twice what was paid over 60 days, joint
  campaign at 2.5 × an open war, « everyone can team up »): every hit is a booked amount on a real ship (never dodged, the
  forecast is exact), always costs virtue, may leak (scandal), the victim hears a rumour with the expected loss and the parry
  price (what the attackers paid, 25 % more against the holder of « Le fossoyeur »), and both sides get every hit and the end report. AIs parry when cheap and aim at the rival
  closest to a victory (conquerors at their cheapest prey); at 75 % they offer a joint campaign (a human gets an invitation).
  Mafia ties (owner's pick 2026-12-07, from the gangs' stars since 2026-12-10): on the ships front, +5 % loss per star
  above ★1, all gangs together, up to +80 %; price, parry and leak unchanged.
- Head-office costs (owner's pick 2026-12-08, "handling 20 ships or more can quickly become a nightmare for a playing
  human"; mechanics doc 12): twelve ships free, each ship beyond costs 250 k$ a month more than the one before (15 ships
  1.5 M$ a month, 20 ships 9 M$), shown before every purchase (broker, auction, buyout window, Office → Finances). The
  fleet-size requirements came down with it: Armada from 18 (26; owner's pick 2026-12-10: kept 6 months, the whole fleet at work at the same time twice, so it
  can't be bought in a day), École de la mer 12 (16); the shadow fleet's ship count (10, was 16) went with the 7-year hold (2026-12-09).
  A human buyer picks which of a bought company's ships to keep, the rest is sold the same day (rule 2). Rivals give
  themselves a ship limit from what one ship earns and trade up instead of adding ships. Lessons (measured): at 100 k$ a
  step a twentieth ship still pays from year 8, so the step must sit near what a mid-game ship earns; any fleet-size
  requirement left above the free ships quietly closes its path (École de la mer at 16 cut reputation wins from 6 to 2
  of 16); a bought fleet turns into cash within two months, so this is not a brake on sole master.
- Blacklist (infamy 80): enforcing ports closed, shadow bank only (half the credit, full for the first company on the
  list, « Ennemi public numéro un »; +15 points), but shady ports'
  shippers ignore reputation (the shadow network) — without it a blacklisted company starves. Warned at 60, and before
  any dark job that would cross the line (including the +10 if customs find the cargo).
- Order of the seas (owner's pick 2026-12-08, "shadow companies should reach a level where some dark jobs actually
  could impact other players… players succeeding at reputation should have another impact on the game"; `sim/order.js`,
  mechanics doc 10): one world gauge 0 (Sans loi) to 100 (Sous contrôle), five named stages, at rest at 60 = the rules as they were. Dark jobs,
  parcels (weighted by how many the company chained in 12 months, owner's pick 2026-12-09: a neutral player's odd job barely
  shows), misdeeds and blacklist months wear it down; aid, denunciations, deeds and months at reputation 90 build it up;
  it drifts back toward 60 by 1 point each month (a harder pull-back below 60 was measured and removed, owner's pick
  2026-12-09: it made the line at 10 a wall). Six rules slide with it for everyone (embargo-mark fine odds, customs finds,
  worn-ship inspections, pirates (lawless side only; new pirate zones wake under 40 and 25), insurance, premium contracts). Rule 1: what is rolled on the way uses the order of the
  departure day, what is taken on board keeps the day it was taken, standing orders never take odds higher than the day
  they were given. On screen (owner's picks 2026-12-09, `ui/seaorder.js`): a card at the bottom, just right of the
  ranking and of its height, on a grey storm sea with chart rays behind the knife and, mirrored, behind the star; the
  knife planted point-down in a table (never a generic dagger) on the left, the gold star on the right; one bar, purple
  shadows fading into white marble, in five equal zones (Sans loi, Eaux troubles, Équilibre, Surveillées, Sous contrôle
  = `orderBand`), a compass needle, north half in the colour of its zone, leaning toward the month's heading (owner's pick 2026-12-12, not a round capsule), no number on it; each move shows
  its arrow and cause in the card's title row, never over the map, no figure, no sound, and the bar keeps the month's trail
  (dotted needle on the 1st's place, hatched stretch, ▼ / ▲ in the stage pill; owner's pick 2026-12-12, « like trust and virtue »); under it, on the journal's cream paper, what the
  stage changes (arrows); a silver line at 10 where the shadow victory ends; hover = the six rules of the day, hover
  the knife / the star = what drags it down / lifts it (weights as bars, thresholds by stage name, your own weight), click =
  what moved it this month and each company's 12-month pull. Never « mers bien
  tenues » (owner: bad name), and no red (domination) or ⚖ (embargo) for the gauge itself. The reputation leader's move is the maritime council
  (`sim/council.js`): reputation 90 with three deeds, one measure a year for six months announced 30 days ahead
  (inspections everywhere, « chasse aux trafics », clean cargo charter), +10 order; a player may pass (rule 2). Below 40
  it meets in emergency session (owner's pick 2026-12-09, so the reputation player can answer a shadow surge): the best
  reputation at 75 or more, no deed needed, picks one more measure, once per fall (the gauge must get back to 60).
  The shadow leader's big job belongs to the shadow-trade thread. Not measured.
- Advantages of the honours (owner's pick 2026-12-08, "records, deeds and misdeeds should give some kind of rewards or
  capacity"; `sim/perks.js`, table in mechanics doc 15): every deed, record and misdeed gives its holder one advantage
  in its own field, written on the honour before it is earned (`perk` text, « Avantage : … »). A deed's advantage is
  kept for good (except « Le Juste », the one deed that can be lost and won back); a record's or a misdeed's leaves with it, and the news says so. What is already signed stays as signed
  (contract pay and payment outcome, a parcel's pay and discretion step, the length of an embargo mark, a campaign's
  leak and parry price, a yard's delivery date): an advantage changing hands never changes a risk on the way (rule 1).
  A new honour gets its `perk` and its function in `perks.js`, called where the rule is computed so the screen and the
  roll agree. Knobs: `PERKS`. Not measured yet (next full balance check).
- Lessons (victory tuning): non-exclusive deeds are the easiest path (nobody can take them from you), so their
  thresholds sit high; a shadow AI must ignore its flag's embargo stance, seek dark ports, avoid gang grudges and refuse
  jobs over 22 % customs risk, or it either never gets dark jobs or loses its fleet to seizures; an AI with no ship
  must be allowed to buy one despite its debt, or it idles forever.
- Rival play styles (owner's pick, `data/aistyles.js`, mechanics doc 16): the leaning says which victory an AI aims for,
  the style how it plays (🏛 Old firm, 🎲 Gambler, ✨ Pioneer, 🔩 Scrapper, ⛰ Giant owner, ⚔ Shark: ships, debt, trade,
  repairs, attacks), shown in one line on its rival card. No two rivals share a style while one is free, and styles fit
  the leaning (no shark among the virtuous, no pioneer in the shadow). Lessons: an AI at its fleet cap must keep
  renewing (oldest ship past its style's age → a new one of the same family, the old one sold at delivery), or fleets
  age to 30 years, cash idles by the hundred million, the new-ship trust bonuses never reach the AI and almost no AI
  game is won (v0.012: 1 of 16); a company under 3 ships plays neutral (filters, borrowing, debt) or a picky style
  never gets going; a poor shark attacks no more than average or it ruins itself. Traded cargo never goes back to a
  port it left (`cargo.passed`, `OUTLET_HOPS`): the outlet test is symmetric and could bounce a cargo forever.
  Misses (owner's call: "the human players are supposed to win; for hardcore, a difficulty level"): on a few smart
  moves (best freight, renewing on time or before a survey, parrying) a rival gets it wrong 40 % of the time in Easy,
  20 % in Normal, never in Hard (`AI_MISS`, mechanics doc 16). The balance tests play Normal, misses included.
- Standing orders (owner's design, `sim/orders.js`, mechanics doc 08): automation is earned and paid for. The regular
  line ↻ needs a crew confirmé or better with all 6 XP points; the captain at the helm 🧭 needs the vieux briscards crew,
  costs 3 × one veteran sailor's wage a day (marginal next to what the ship makes, owner's call) and picks like the AI
  with no estimation error, within the player's limits. Taking
  control back from the captain without a call costs one Vieux briscards rank (the old hand leaves). A basic
  crew means every order by hand. Receipts stay manual (cashing in is the fun part). Rule 1: a ship under orders never
  takes a risk the player did not see when giving the order; a new one makes it call and wait.
- Ship readability (owner's design): broker cards and ship sheets (Appareiller tab; the shared header keeps only picture, condition, fuel and one-liners, owner's call) list pros and cons as scales, never figures
  (`SHIP_ROLES` in `ui/shiproles.js`), so new players stop picking the biggest radar star (the radar's capacity,
  economy and range axes all grow with size). The ship's discretion at customs is shown as a 5-step scale with its
  sources on every parcel and dark-job offer; every graded scale uses one rising-bars icon (`ui/grade.js`, owner's call). Ship cranes (`gear`) load at medium-port speed in small ports, the
  1970s tanker is single-hulled (owner's call: no refusal, but a 49 % check at each strict-port call, fine (doubled in
  the three cleanest: Valdez, Le Havre, Yokohama) and trust loss like a detention, `HULL_CHECK` in `incidents.js`, until a reinforced hull is fitted), and the small general cargo
  ships come with the transponder (always on once fitted, owner's pick 2026-12-13: no switch, no gap in the track). Owner's call: no built-in hiding places (players can
  commit further by fitting them). To check in the final pass: `BALLAST_HOLD` pays the empty-return premium on every
  oil, gas and fruit contract, even when the ship chains loaded legs (refined products: 22 exporters, 29 importers).
- Lesson (shippers): a client's loyal-partner reservations must be extra offers on
  top of a port's contract pool, never take its slots, or idle fleets pile up.
- Ice (rule 1): freeze/thaw dates are random each year but the window is always shown,
  the exact date is announced `ICE.announce` days ahead, and every ice cost (escort in or
  out, risk at arrival) appears before the decision. Notifications (owner's call): one global freeze and one global thaw
  event when `ICE.season` (80 %) of the seasonal ports have changed, not one per port (each port still goes to the
  news); the 14-day announcement only alerts companies with a ship at, bound for, or planned for that port. The Northern Sea Route is only routed
  when safe (never a gamble); seasonal ports may be a gamble, with the risk shown.
- Dark jobs (owner's choice: "insane advantage, but tarnish forever"): very high pay is
  balanced by permanent infamy (reputation cap → fewer premium contracts, dearer credit),
  which strikes when you are found out (owner's call 2026-11-29): until then it fills a secret file with no effect,
  made public at the first dark cargo customs find or at the blacklist line (`addInfamy` / `revealFile` in `sim/shadow.js`),
  tougher customs (impoundment) and, for a job delivered late, a gang grudge shown on the map (seizure risk at each
  call, ransom or abandon, rule 2). The shadow network (owner's pick 2026-12-09, « very clunky for humans »): every
  port of an embargoed country has a gang (the four Russian ones added), jobs wait
  on each gang's board (one a month, weekly at a shadow home; read only at the quay: Viktor names the cities with work, a ship with empty holds there gets the deal film then the board, owner's pick 2026-12-09),
  sanctioned cargo for tankers and bulk, terms fixed when taken (one leg of fuel, ice windows), leaving a job is free.
  The Mafia's stars (owner's picks 2026-12-10, `sim/mafia.js`, mechanics doc 11): each gang city rates you ★1 Coursier,
  ★2 Homme de confiance, ★3 Associé, ★4 De la famille (silver star, purple outline, level inside; on the order card no digit,
  the gold star across from it outlined in white (owner's pick 2026-12-12), in place of the knife, which stays the shadow fleet's symbol; in text the glyph ✮ + level, never the
  gold ★ of reputation). Climb: 2 parcels; 2 favours + 1
  parcel; 3 dark jobs + 1 favour + 1 parcel (shadow home starts at ★2). « Activer vos contacts » from ★2 (ship at the quay,
  holds empty, a random wait, a mission for you alone, kept 7 days); favours at ★2 (loan, envelope, hideout: low pay, low
  risk, no infamy); the board and the quay offers from ★3, only jobs at or below your star (the best paid and riskiest at
  ★4: VIP, drugs, sanctioned crude and LNG, big job). Perks in that city: ★2 papers −25 %, ★3 a late job forgiven, ★4 no
  customs search. Caught: a parcel erases a mission, a dark job / sanctioned cargo / VIP / big job costs a star. The
  port page and the shadow page show stars and perks only; missions only through the contacts. Mafia theme on every gang
  card. Not measured.
  The VIP passenger
  (owner's picks 2026-12-09): any ship, paid like a big job; caught, the authorities are fine with it, the Mafia is not: for a
  year (or until it strikes) the first ship of yours sitting empty at a quay of that country explodes or vanishes, uninsured,
  unless you pay the blood price (the job's pay); shown on the map, in the important notifications and before sailing there. People smuggling, not human trafficking (store policies).
  Aftermath news never names real groups. Winks at real brands only on reliable shippers.
- Map/routing: `tools/build_world.mjs` opens three Arctic corridors north of 66° N
  (Barents–Kara, Northern Sea Route marked as canal `nsr`, Chukchi–Beaufort); the rest
  stays pack ice. Distance tables store closed-passage cases as diffs.

### Final balance pass (done) — targets to preserve

Full results and their history: `docs/balance/history.md` (add new runs there, not here). Targets: population runs
(5 years, 96 companies) with no bankruptcy and every home port viable; no strategy dominant over 16 seeds (each wins
some markets); every ship model profitable; AI-only victory games won about half the time, first victory around
year 9–10, no victory path dominating; 10-year runs: no AI goes bankrupt (a rival bought out is the domination path at
work, not a failure: `tests/sim.test.mjs` prints the two apart; seeds 1 and 2 lose one or two companies to takeovers on v0.013 too).

- Lesson (home ports, starting-cities check on v0.032, 2026-12-08): the flag's profit tax compounds over a game and
  outweighs the port's perk, crew wages and loan rate together (cities under 12 % won 24 of 48 full games, the others
  18 of 138; zero-tax cities 8 of 9). Owner's pick, no test asked: every tax under 12 % moved halfway to 12 % (range
  now 6 to 21 %). Keep the spread narrow; a perk cannot make up for a wide tax gap. The population suite cannot rank
  home ports (one or two games each): use the cities runner in `docs/balance/reports/2026-12-08-v032-check/tools/`.
- Lesson (profit tax, owner's save 2026-12-10): the tax is monthly on the books, so a cargo bought one month and sold
  the next was taxed on its whole sale (4.84 M$ instead of 2.72, unannounced). Losses are now carried forward
  (`taxDue`, `company.taxLoss` in `sim/home.js`) and the coming tax is shown in Finances, Résultats and, when it beats
  the cash, the important notifications. A purchase booked in the books (`rachats`) stays out of the tax base, or a
  carried loss would erase years of tax.
- Lessons: used-ship prices must follow earning power (slow `AGING.dep`),
  otherwise cheap old hulls give runaway returns; the AI must price expected
  embargo fines (it now does, `embargoCost` in `ai.js`) or it bleeds billions. No ship may be worth more than it
  costs the moment it is bought (playtest 2026-11-28): a new build is priced on the same `shipIndex` as its value,
  keeps its yard factor, and pays its flag aid back if sold within `NEWBUILD_AID.years`; a used listing never sits
  below its value (`LISTING_MARKUP` in `game.js`).

## Conventions

- **Code health (read `docs/code-health.md` before adding a helper, a setting or a saved field):** sums and
  percentages through `sim/format.js` (`money`, `num`, `pctOf`…), money booked with `book(state, …)`, storage only
  through `ui/storage.js`, a new saved field gets a default in `fillDefaults` (`sim/migrations.js`) and released
  saves in `tests/saves/` must keep loading, no dead exports or imports. `node tools/code-check.mjs` (npm test, CI)
  enforces the mechanical rules.
- In-game text is French; code comments in French.
- English option: French stays the source language in the code. `web/js/i18n.js`
  translates every French text as it reaches the screen (DOM text nodes and
  title/aria-label attributes via a MutationObserver; map canvas labels via `tr()`),
  using the dictionary `web/js/i18n/en.js` (French text → English, `{0}` for
  variable parts, which are translated recursively). Whenever you add or change a
  French UI/news text, add its English entry, then run `node tools/i18n-check.mjs`
  (also part of `npm test` and CI): it fails while any code text, or any text a 2-year
  game produces (notifications, news, logs, with trap ship names), still shows French in
  English. The translator only sees whole text nodes: a template whose variable part is a
  French fragment (`…${x}${glace ? ' (classe glace)' : ''}.`) is recomposed with each fragment
  and must translate too, and French text glued with `+` is refused (write a template or
  separate text nodes). `node tools/i18n-screens.mjs` (Playwright, not in CI: run at release, part of `npm test`)
  plays a 2-year game in English in a hidden browser, opens every panel, tab and event
  window, and fails on any French actually on screen (runtime-glued pieces, lone words,
  status labels, French around names in `data-no-tr`). Proper names and never-shown texts go in `tools/i18n-ignore.json`. In French, the
  screen contracts generated text around names (`frenchGrammar` in `i18n.js`: « à Le Havre » → « au Havre », « du Écume » →
  « de l'Écume »): write templates plainly (`à ${port}`, `du ${ship.name}`), never pre-contract them. Ship,
  company and captain names are registered at runtime (`registerGameNames`) and treated
  as untranslatable tokens, so any player-typed name works inside a sentence. Served on
  localhost or with `?dev`, the game warns in the console about every text still in
  French (`window.__i18nMissing`). Mark an element `data-no-tr` to leave it untouched.
- Vanilla JS ES modules, no build step (`web/`), Android WebView wrapper in `android/`.
- Interface size (`web/js/ui/scale.js`, owner's pick): one reference format, 16:9 at 2560 × 1440 (the owner's screen); check
  every screen change there first, then 1920 × 1080, 2560 × 1600 (16:10), 3440 × 1440 (21:9) and, for the map and the side
  panel, 3840 × 1080 (32:9, two 1080p screens side by side). The page is zoomed by
  `uiScale()` = the largest 16:9 that fits the screen (the code counts in 1920 × 1080 px: 1 at 1080p, 1.33 at 1440p), never
  below 0.75 on small screens (`MIN`), adjustable in the ☰ menu. On other shapes the interface keeps that 16:9 size, anchored
  to the edges, and the map fills the rest (no black bars); dialogs and scenes stay centred cards of bounded width. On a screen
  wider than about 2.5:1 (32:9), the fully zoomed-out map still shows the whole world top to bottom (dragged down, its top stops under the top bar, `topInset`, so the Arctic route can always be seen; owner's pick 2026-12-14) and repeats at the sides
  like an online map (owner's pick 2026-11-30): anything drawn at a point of the world goes through `eachCopy` in `map.js`.
  The side panel can't be dragged wider than on a 16:9 screen of the same height. Write `calc(N * var(--vw))` / `var(--vh)` instead of `vw` / `vh`, convert screen coordinates with `localRect()` /
  `viewport()` before positioning an element, and size a canvas with `pixelRatio()`; the map stays `.unzoom` and scales its own drawings.
- Ship art (owner's pick): hand-pixel look, drawn procedurally from `SHIP_ART` (`ui/shipshapes.js`, proportions in metres, beam `B`). Detail
  views (inspect, ship sheet, broker cards, thumbnails) use `ui/pixelship.js` (a `<span class="px-ship">` that gets a
  canvas, slot `big` animated at 8 fps; in the new-ship order window the ship floats in its yard's showroom, one country style
  per yard, owner's pick 2026-12-10: `room` option, `ui/showroompx.js`; a ship on order is built in the same hall, basin
  drained, opened from My fleet or its 🚧 yard tag on the map, owner's ask 2026-12-11: `buildWindow`, `room: 'showroom:<yard>@<share>'`); the map uses side-view sprites from `ui/mapships.js` (laden = company hull,
  empty = pale hull with a company stripe, routes dashed in the company colour) or, at the player's choice (owner's pick 2026-12-04, ☰ → Affichage → Navires sur la carte; from above by default since owner's pick 2026-12-07, a player's own pick is kept), ships turned to their heading, three-quarter (8 headings) or from above (16), rendered from the same `SHIP_ART` as voxel models (`ui/mapheading.js`); the wake shows the pace relative to the ship (`paceOf`: eco = a short pale stub, no white foam, no smoke; service = white wake; full = long wake, bow wave, grey smoke), and black smoke at every zoom means an old (over 20 years) or worn ship, thicker when damaged (`sootOf`, owner's pick 2026-12-04). Two styles,
  fine (default) and chunky, switched in the ☰ menu (`pda-ship-style`); both must keep working. The Escale and Chantier tabs show the ship from the bow at about 20° (owner's pick 2026-12-13, `ui/shipbow.js`, `view: 'bow'`; finer pixels than the side view, one screen pixel each, owner's pick 2026-12-14):
  docked at a terminal quay whose berth and yard follow the type while in port (the port fills the right side, no isolated pier), open water at sea; the hull continues under the waterline and the painted sea runs to
  the camera's own horizon, so nothing floats (owner's ask). Event scenes (owner's pick)
  draw the player's real ship, always chunky, to scale on the 200 × 112 scene grid (0.55 px per metre: a coaster stays
  small, a Capesize fills the frame, a giant overflows), anchored by the bow, slopes by shifting pixel columns, never
  rotating (`sceneShip` / `sceneShipOf` in `ui/sceneship.js`; scenes with no ship of the game use a stand-in model).
  New ships look newer by generation (owner's pick, `ui/futureships.js`): pass the drawing key `artKey(type, gen, opts)`
  wherever a ship is drawn; 2028 X-bow and pale hull, 2029 wing sails, electric ships on hydrofoils (small ones hover).
  The level-up, record and misdeed scenes paint the pixel office (`ui/officescene.js`). Map sizes (owner's pick): ships ×1.5 and port names 13 px
  at 1920 × 1080, times `uiScale()` (`MAP_SHIPS`, `CITY_PX` in `mapships.js`); ships grow with the zoom by whole-pixel steps
  (owner's pick: pixels ×1, ×2, ×3 by the rounded square root of the zoom, `shipZoom`); port names are drawn over the ships,
  under the selected ship and the tags' badges; chunky blocks stop at 3 screen pixels before that zoom step. Docked ships
  are not drawn on the water (owner's pick 2026-12-05: zoomed out, the free water was often far from the port): ships
  in port make tags at the end of the port's name, one per company at every zoom (yours first: pill in your colour, 🚢,
  count, badge of the most urgent activity; a rival's is smaller, no badge, so its ships never vanish when they dock);
  one ship → click opens it, several → the port page on its ship list; such a port is always named (`drawTag` in
  `ui/map.js`, mechanics doc 01).
- Guided tour (`web/js/ui/guide.js`): bubbles point at real buttons through stable markers
  (`data-guide="buy|accept|dest|sail|collect"`, panel tabs' `data-tab`, rail `data-panel`).
  Keep these attributes when reworking those buttons, or the tour silently loses its targets.
- ☰ menu (owner's pick, `ui/gamemenu.js`): tabs at the top like the panels, ⚓ Partie, 👁 Affichage, 🎬 Scènes, 🔊 Son, 📖 Aide, language
  button in the corner; settings switch in place (the menu stays open). A new setting goes in the tab that fits, not a new button;
  a scene players may not want to see gets its "scène / nouvelle" row in Scènes (owner's pick 2026-11-30), greyed while Illustrations is off.
- Office keeps 5 tabs (Finances with insurance at the bottom, Résultats, Compagnie, Chargeurs, Concurrents: the same rival
  cards as the domination medal's tab, buyouts and campaigns, owner's pick 2026-12-10). Each victory has a
  medal button under the side rail (🚩 🌟 🏆 🗡, own colour, texture and outline: domination red flag cloth with black iron, reputation white marble with gold, legend blue waves with yellow, shadow purple shadows with silver, owner's picks 2026-12-07, tiles in `web/css/vic/`; the ★ score stays gold; progress ring around it) (`.vic-rail`, `data-victory`) opening panel `victory` with tabs: `course` plus
  domination → `concurrents`, `classement`; reputation → `hauts-faits`; legend → `records`; shadow → `mefaits`.
  The reputation star ★ is always gold (`--star` / `.star` in `style.css`).
- Logo (`web/js/ui/brand.js`, owner's choice): the sunset-anchor seal crowning a sea-chart plaque, name in Stardos Stencil
  (`web/fonts/`, OFL), tagline "Your fleet awaits, Captain" in English in both languages. One master anchor (`anchorShapes`)
  for the logo, app icon, cursor stock and Steam assets; the "Ancre" company emblem (`logos.js`) is a separate drawing.
  Title card, intro and credits draw the plaque with `brandTitle` (`data-no-tr`). Icons and the logo-only Steam assets are
  made by `node tools/brand/render.mjs` (Playwright, not in CI) into `web/icon.svg`, `web/icons/` and `store/`
  (`store/README.md` says which file goes in which Steamworks slot). Ask the owner for direction before drawing new art.
- Text font (owner's pick 2026-12-01): Saira (`web/fonts/`, OFL, variable 100–900, latin and latin-ext) for all plain
  text, numbers, buttons, tabs and the map's port and country names: `--sans` in `style.css`, `SANS` in `map.js`, credited in
  `credits.js`. Titles and names stay in Stardos Stencil. A new font stack or canvas `font` uses these, never `system-ui` alone.
- End credits (`web/js/ui/credits.js`): film-style roll on `musique/generique.mp3`, every game animation fading in
  and out around it (captions use the player's own figures), after the victory screen and from the title screen (link shown only once a game has been finished, owner's pick). No scene names under the extracts; they fade in, drift slowly and fade out.
  `AUTHOR` holds the name shown for the author; add a scene to `NOT_ALONE` if it cannot draw without game data.
- Icons (owner's pick, "smooth" style: ink outline, flat fill, one shade, one highlight): the code keeps its emoji and
  the colour font `web/fonts/pda-icons.woff2` (COLR, `unicode-range` limited to the game's emoji) draws each one in the
  game's style, in the DOM and on the map canvas. Every font stack starts with `var(--icons)`, every map `g.font`
  with `PdaIcons`. Drawings in `tools/icons/` (`cps.mjs` says which emoji each replaces), built by
  `node tools/icons/build.mjs` (Python fonttools, picosvg, skia-pathops). `node tools/icons-check.mjs` (npm test, CI)
  fails on any emoji without a drawing: draw it, or list it in `TEXT_GLYPHS` if it should stay plain text. Sizes: 16 px
  in 14 px text, 32 px drawings at 28 px (rail, goods tiles). Goods are grouped by ship on shelves (Markets → Goods).
  Ask the owner for direction before adding a new family of drawings.
- Original game only: never reuse the name, art, music or screens of
  *Ports of Call*; keep only the general mechanics.
