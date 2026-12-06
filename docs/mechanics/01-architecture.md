# 01 · Architecture and game loop

## Layout

```
web/                     static site (no build step), also wrapped by android/ (WebView)
  index.html, sw.js      page + service worker
  js/main.js             entry: app object, render loop, notification handling, saves
  js/i18n.js, i18n/en.js French→English translation at display time; in French, `frenchGrammar` contracts
                         generated text around names (« à Le Havre » → « au Havre », « du Écume » → « de l'Écume »)
  js/sim/                pure simulation (no DOM) — everything in these docs
  js/data/               static data: ports, flags, ships, goods, clients, equipment, offices,
                         sanctions (and port gangs), names (ship names by language, AI company names, trading houses),
                         alliances (colour families of the political map);
                         generated: world.js, distances.js, countries.js, countryshapes.js (country outlines and
                         neighbours of the political map, loaded only by that style)
  js/ui/                 panels, map, scenes (pixel art), audio, saves, guide, credits
  cartes/                textures of the map styles (NASA Blue Marble, public domain: depth, land colours, relief,
                         shade, and milieux.png, the satellite measures the fine pixel and cut paper styles read
                         land types from), made by tools/map/textures.py
  sons/                  recorded sounds (list and sources in sons/LISEZMOI.txt)
tests/                   balance tools (node), see CLAUDE.md; saves.test.mjs + saves/ (released games must load)
tools/                   generators: build_world, build_distances, build_countries, build_countryshapes, i18n-extract;
                         i18n-check (guard: no French left in the English version),
                         i18n-screens (same guard on the real screens, hidden browser),
                         code-check (guard: storage, formats, dead code; rules in docs/code-health.md),
                         save-fixture (makes a test save from any version of the game),
                         map/textures.py (the map style textures in web/cartes/, from NASA Blue Marble tiles)
docs/mechanics/          this reference
```

The other repository (`Rocket-to-planet`, "Fusée Planètes") is a separate kids' space game, unrelated.

## Simulation entry points (`web/js/sim/game.js`)

- `newGame(opts, ctx)` → state. Seeds `Rng`, `initMarket`, creates companies (cash from
  `DIFFICULTIES`: facile 12 M$, normal 8 M$, difficile 5 M$; AI skill 0.7 / 1 / 1.3), assigns AI
  leanings (shuffled, then swapped so a shadow home port gets `ombre` and a hub gets `conquerant`),
  starting trust = virtue = `rating × 0.5 + 25`, 3 market days, contracts, 3 starter contracts per
  home port (2 `caboteur` + 1 `polyvalent`, `minRep 0`), starter used ships at each (start) home port.
- `tick(state, ctx, hours)` → `notes[]` for the UI. Runs `stepHour` per hour.
- Old saves are upgraded by `migrate(state)` in `sim/migrations.js` (`SAVE_VERSION = 4`, numbered `STEPS`: 3 = Northern Sea Route, 4 = fragile-coast bans move to the polluter,
  `fillDefaults` for fields added over time and new ports/goods; rules in [code-health](../code-health.md)).
- `ranking(state)` sorts by net worth.

### Order of one hour (`stepHour`)

1. `state.t += 1`; `moveStorms`.
2. For every ship: time accounting (`ship.hours`, `shipTrack().h` by `activityOf`), then
   `sailHour` (at sea) or `portHour` (in port).
3. New-build orders due → `deliverOrder`.
4. Every idle AI ship → `aiShipIdle` (see [16](16-ai.md)); every human ship with standing orders → `ordersHour`
   (`sim/orders.js`, see [08](08-voyages-routing-ice.md)).
5. If `t % 24 == 0` → `daily`.

`portHour`: idle fuel burn; when `busyUntil` passes, finishes the activity: delivery after
unloading (`deliverContract`), dark-job offer after unloading in a dark port, repair target
applied, pending detention / bogus hold started, prospect resolved, queued `plan` launched
(`act.runPlan`), family-first contract created, "ship ready" note.

`sailHour` and `arrive`: see [08](08-voyages-routing-ice.md).

### Order of one day (`daily`)

```
dailyMarketUpdate → dailyEvents (+ eventOpps: tenders / lots an event asks for) → dailyStorms → refreshContracts → refreshOffers (parcels)
→ dailyReceivables → clientsDaily → plotsDaily (also flushes queuedNotes) → takeoverDaily
→ shadowDaily (blacklist) → iceDaily → endHullBans (fragile-coast tanker bans that end) → darkDaily (aftermath, disasters)
→ tradeDaily (tenders, bargain and dubious lots) → auctionDaily (ship auction) → loansDaily
→ homeDaily (family rival, family contracts, shadow lender) → techShow (1 January: the yards' new step, `techshow` note)
→ per ship: insurance premium, crew + equipment upkeep, opex (laid up: crew ×0.2, opex ×0.3), captain's fee (`ordersDaily`),
   self-repair of 2033+ hulls (`selfRepairDaily`)
→ per company: debt interest, overdraft interest (20 %/yr), checkBank, AI: aiDaily,
   aiPlots (day%30==15), aiTakeover (day%30==20)
→ weekly (day%7==0): refreshUsedMarket, recordHistory
→ 1st of month: monthly (quarterly report, trust and virtue, on the 1st of Jan/Apr/Jul/Oct, tax, books roll, standing summary note, reliability memory fades)
→ levelsDaily → honoursDaily → victoryDaily → checkEnd
```

Order matters: e.g. victory is checked after honours; bank seizure happens before AI daily.

### Monthly (`monthly`)

Tax = positive monthly profit × `FLAGS[flag].tax`; `month` book rolls to `lastMonth`;
standing log (`standingMonth`) rolls to `standingLast` and a `standing` note is pushed for humans.

### End (`checkEnd`)

Duration elapsed (`settings.duration` years; 0 = endless) or every human bankrupt. Victories end
the game earlier (`victoryDaily` sets `state.over`).

## State shape (main fields)

```
state = { version, seed, t (hours since 1 Jan 2027), rng (Rng state), nextId,
  settings: { duration, difficulty, autoPause, victories{domination,reputation,legend,shadow} },
  market: { world{good:index}, freight{hold:rate}, cycle, fuelPremium, shipIndex, repairLoad },
  ports: { port: { good: { ou, imp, stock } } },
  companies[], ships[], contracts[], used[] (broker), orders[] (new builds),
  storms[], canals{suez|panama}, strikes{port:until}, news[] ({t, text, company, kind}, plus `ev` = world-event id and
  `topic` = opp | ice | season | end when set, `sim/core.js` `news`), seen{company:{alerts, fleet, news}} (read marks:
  red counters, newspaper diamond), payments[], receivables[],
  offers[] (parcels), cases[] (customs bribe choices), plots[], bids[], tenders[], lots[], dubiousLots[], auction,
  aftermath[], goodwill[], clients{id:{rel,downUntil,named}}, disasters{}, ice{}, iceSeason,
  oilCrisis, records{}, evil{}, familyRival{}, spills[], wrecks[], stats{}, marketHistory[], trustReport,
  lastEvents{} and followUps[] (world-event memory and delayed closing news `{t, text, ev}`, [10](10-world-events.md)), rivalSeen (last
  rival used-ship purchase shown), queuedNotes[], victoryClaimed, over }
```

Company: `id, name, human, homePort, flag, cash, debt, reputation, confidence, virtue, infamy, secretInfamy (hidden dark-job file),
trust{port}, grudge{port}, clients{id:{loyalty,deliveries,grudgeUntil,incidents,last}},
lenders{port:n}, lender (shadow lender), bans{flag:until}, hullBans{port:until} (fragile coasts closed to its unreinforced tankers), insurance, level, hon{…}, rel{d,s} (reliability), trustQ (quarter: trust start, on-time, by client, virtue start `vStart` and causes `vBy`),
blacklisted, reprieve, repHold, creditCut, bankNotice (bank seizure deadline, 0 = none, [12](12-finance-bank.md)),
lastBuyout, sizeWarned[], riskWarned{}, hostileSeen (takeovers by size, [14](14-rivalry-takeovers.md)), domHold{since,told}, domTold
(number-one clock of « Seul maître à bord », [15](15-victories-honours.md)), month/lastMonth/total books, history[], pastShips[], brokerAlerts[], futureDone[] (on-time future contracts, trust bonus),
ai{skill, nextFleet, daring, leaning, style (play style, `data/aistyles.js`), noEmbargoUntil, pool, noTrade}`.

Ship: `id, owner, type, name, builtT, condition, fuel, status, port, busyWhat, busyUntil,
voyage{from,to,speed,closed,progress,departT,nm,eta,waitCanal,stalledUntil,storms,startCond,nsrEscort},
cargo{good,qty,hold,contractId | cost,boughtAt,passed,loan,floor,aim (price aimed at departure, trade report), damage}, plan, pendingDelivery, crew,
xp, skills, equipment[], taint, contraband, dark, seized, hijacked, iced, tip, detention,
heldBogus, repairTo, yardK, aid, gen, opts[], warrantyUntil, surveyDue, fakeCert (yard survey, sim/survey.js), papers (rewritten papers, sim/shady.js), fuelDeal (automatic full tank, crew advice), elecAhead (green city
electric lead), aiRetire (AI: id of
the order replacing it, sold at delivery), st (results tracking), log[]`.

## Runtime context (`sim/context.js`, not saved)

`makeContext()` → `ctx` with the `Router`, a per-ship route cache, and:
- `closedCanals(state, draft, ship)` — Suez/Panama closed by event or draft limit; NSR closed if
  draft > 14 m or not `nsrUsable` (ice).
- `distanceInfo(from, to, closed)` — reads `DISTANCES` / `DISTANCES_CLOSED` tables (falls back to
  live routing if the closed-set diff is missing).
- `route(from, to, closed)` — full polyline with `canalAt` (nm where each canal is crossed).
- `shipRoute`, `shipPosition`, `forget`.

## RNG and determinism

`Rng` (`sim/util.js`) is a seeded PRNG; its state is stored in `state.rng` after each tick.
Any added random draw reshuffles all later events for a seed (CLAUDE.md: compare balance variants
on the same seeds). Ice dates use a separate hash of (seed, place, year) so they don't consume RNG.

## Notifications to the UI

Sim functions push objects `{kind, company, shipId?, text, …extra}` into `notes` (only for human
companies, via `note()` in game.js). Code paths that run outside the daily cycle (actions, contract
generation) push to `state.queuedNotes`, flushed into the next day's notes by `plotsDaily`.
`main.js → handleNotes` maps `kind` to popups/scenes/sounds and auto-pause. Kinds include
`idle, depart, arrival, payment, incident, breakdown, storm, sunk, fuel, detention, held, customs,
sanction, patrol, pirates, hijack, seized, darkoffer, paid, aftermath, golden, goldenTaken, aid,
tender, tenderCommit, tenderDelivered, lot, lotCommit, lotSold, lotBought, threat, scandal, sabotage, bid, takeover, absorbed,
takeoverRisk, victoryAlert, level, deed, record, recordLost, evil, blacklistWarn, blacklisted,
ice, iceSoon, icecaught, crew, prospect, banker, bank, bankDraw, bankrupt, lowCash, standing, trustReport, event, over, info, broker, techshow`.
When an `idle` or `prospect` note stops time, `openWaitingShip` opens that ship's sheet (and centres
the map on it), unless the player is already giving orders to another waiting ship.
Fewer interruptions (owner's call, with standing orders): ships on a regular line or under the captain at the helm
send no `idle` note (only a call: "Le X vous appelle : …"), and the time stopped by their receipt resumes once it is
collected (the receipt itself stays manual). The `arrival` note ("arrivé et décharge") only plays its sound, its
toast kept during a strike at that port. Rivals' `tenderCommit` / `tenderDelivered` toasts show only for a tender the
viewer chases (a commitment, or that good on board one of its ships; `chasesTender` in main.js). Ships waiting for the
player are counted with `waitsForOrders` (`sim/orders.js`), summed over human companies by `awaitingOrders` in
`main.js` (plus a ship whose bought cargo waits on its open Appareiller tab, `app.tradeHold`). Owner's rule: with
auto-pause on, nothing restarts time while that count is above zero. Scenes and windows that open by themselves
(`popup` / `playScene` → `nextScene`) restart time when the last one closes only if no ship is waiting; otherwise
`autoResume` restarts it once the last waiting ship gets its orders. Only the player's own ▶ / Space overrides it.
Money blows (owner's rule 2026-12-04: fines, seizures, sinking, oil spill, bank notes, cash under 100 k$; `LOSS_KINDS`)
set `app.moneyHold`: time stays stopped after the scene closes, auto-pause or not, until the player restarts it
(see [12](12-finance-bank.md)). **Tab** opens the next waiting ship (Shift+Tab the
previous; not while typing or with a window open), or says none is waiting.

The **important notifications** panel (rule 1) is `ui/alerts.js`: it recomputes from state
(uninsured ships, held/seized ships, low fuel, overdraft, loans due, threats, lender quota…).
Each alert carries its full sentence (`text`, shown on hover) and a one-line `short` = [who, what with the key figure]
that the panel lists, one row per alert sorted by urgency (owner's call: bare minimum). A new alert needs both.
Crew specialties to choose are one grouped row at the very bottom (`N équipages · spécialité d'équipage à choisir`,
opening the first ship's Crew tab). The `crew` note plays the `crewxp` pixel scene, one per company, with a "Choisir la
spécialité" button that opens the first ship's Crew tab; like every scene it stops the clock. The scene (owner's pick
2026-11-29, redrawn for v0.018) is a close-up of the ship's deck in its own colours (house, bulwark and deck from the
ship's livery, funnel in the company colour, rust streaks by wear); the captain walks out of the bridge and pins a medal
on the first crew member, then the crew cheers, a hard hat flies and the whistle blows steam (no star: the gold star is
the reputation's). The crew lines up by level like the Escale tab's portraits (`CREW_LINEUP`, `CREW_LOOK` in
`ui/scenes.js`, variant = `ship.crew`): deckhands, then the officer with binoculars, then the chief engineer, then two old
hands at nightfall (grey beard and beanie only); figures are the clean-search close-up's (`laugher`, ×3). Optional like the rival ship scene (owner's call
2026-11-29, which reverses the v0.012 toast): a "Ne plus montrer ces scènes (juste une ligne de nouvelles)" box on the
scene, or ☰ → Scènes → Points d'équipage (scène / nouvelle), a device setting (`KEYS.crewUps`, `crewUpsOn` in
`ui/scenes.js`); with event scenes off (☰ → Scènes → Illustrations) it is off too. Each point earned by a player's crew is always
a `fleet` news item (`sim/game.js`), so it goes to the newspaper like a rival's ship purchase, and with the scene off
that item is all there is (plus the important-notifications row); rivals' crews make no news (dozens of points a year
would drown the line). The `crewxp` scene is also drawn in the end credits.
A rival's new or bought ship (`rivalship`, from `act.notifyRivals`: every new build, used purchases at most once a
month) plays its scene with a "Ne plus montrer ces scènes" checkbox (owner's call, since rivals now renew their fleets);
ticked, it is only an item in the newspaper (`ui/newspaper.js`). The choice is a device setting (`KEYS.rivalScenes`, `rivalScenesOn` in
`ui/scenes.js`) and the ☰ → Scènes line "Navires des concurrents : scène / nouvelle" turns it back.
A broker alert match (`broker` note) plays the `brokerfound` scene (owner's pick 2026-11-29, the toast was easy to miss):
the listed ship at the quay, drawn from the listing (`sceneListing` in `ui/sceneship.js`, seller grey `LISTING_COLOR`),
a blank for-sale board, a price tag on the gangway and the broker ringing a bell; nothing reads as bought (no papers, no
stamp). "Voir l'annonce" opens the broker on it with time still stopped. Its "Ne plus montrer ces scènes" checkbox
(`KEYS.brokerScenes`, `brokerScenesOn`) and the ☰ → Scènes line "Alertes du courtier : scène / notification" bring
back the toast with **Voir**, not the newspaper: an alert is private and the newspaper is public.
A rival's first takeover offer on the player's company (`bid` note with `first`, once per game: `company.hostileSeen`)
plays the `hostile` scene (`ui/scenes-honours.js`): the player's office at night, the rival's share certificate
(`shareCertificate` in `ui/logos.js`) lands on the desk while its envoy walks out; **Réagir** opens the offer. ☰ → Scènes
line "Offre de rachat : scène / notification" (`KEYS.hostileScenes`, `hostileScenesOn`); later offers are the toast
and the offer window.
A new office level (`level` note, `levelUp` in `main.js`) plays the `office` scene, the elevator (owner's pick
2026-11-30, `ui/scenes-office.js`): the old room slides down, a floor slab passes for each level gained (with the rooms
in between), the new room comes down from above and settles by one pixel, a brass floor dial swings to the new level
and lights it, then confetti. Entering the blacklist (`blacklisted` note) plays the `blacklist` scene, the departure
board: the same office turns over tile by tile into its blacklisted version, with the full notice and **Compris** under
it. Both draw the real rooms (`officeShot`, honours included) and have no ☰ row of their own (at most four level-ups a
game; ☰ → Illustrations turns them off, back to the 🏢 toast and the notice window). A sound file for either
(`sons/scene-office.mp3`, `sons/scene-blacklist.mp3`, listed in `SCENE_SOUNDS`) replaces the cash register or the dull
thud (`audio.hasSceneSound`). The elevator has its sound (owner's file, 2026-11-30): a 4.3 s cut of a Pixabay freight
elevator, start clank at 0.45 s, motor, stop clunk on the 2.4 s arrival, gate opening, fade; timings and source in
`sons/LISEZMOI.txt`, credit in `ui/credits.js`. The blacklist board has its sound too (owner's files, same day): a dark
music cue whose third hit lands as the last tiles turn (3.07 s), under the flaps from 0.65 to 3.2 s, 5.7 s in all.
**En ce moment** (`ui/worldnow.js`, owner's pick 2026-12-05, replacing the scrolling news line of v0.016: "I usually do not
take the time to read it"; in one test year it carried 109 items, a third repeating the opportunity cards, a fifth ice
dates port by port, a fifth rivals' small moves): after the reputation block, a paper well with the 📰 tag, then one still
chip per thing in effect that changes the player's business (`worldNow`): a closed Suez canal or a Panama draught limit,
each dock strike, the global refinery crisis (with days left), the ice (seasonal ports and the Northern Sea Route closed),
and each world event while its story lasts (until its closing news is due, `followUps` with `ev`; `STORY_DAYS` (60) for
the events that have none: record harvest, China, container rush, recession, overcapacity, recovery, oil glut). A chip
is an icon from the game's set, one or two words, arrows by the player's interest (house rule: green pays you, red costs
you, e.g. fuel ▲ red, bulk freight ▲ green; a goods price arrow is green or red only when one of your ships carries that
good, else ink), days left in teal when the end is known, and how many of the player's ships it touches in red ink
(`canalShips` for canals, ships in or bound to a struck or frozen port, tankers for the refinery crisis), with a red left
edge; no red count pill, which would read as unread items. ⛔ marks closures (🚧 is the canal toll in Set sail). A teal
diamond marks a chip under `FRESH_H` (72 h) old (owner's pick: not red nor the star's gold); a new chip drops in (not
with ☰ → Animations off). Hover: the event's title and its "Pour vous", the end date and the ships touched, one sentence
a line. Nothing in effect: « 🌊 Mer calme ». The well hugs its chips, so the right quarter of the bar stays free for online
play; short of room (a selected ship's info comes first) the words drop and icons, arrows and days stay (`tight`). A
click opens the newspaper; the 📰 tag glints in teal when a new item reaches it. World events (`event` notes) and rivals'
ships (`rivalship` without its scene) do not toast: the chip and the newspaper are the announcement; event scenes and
the important notifications are unchanged (`ui/alerts.js` reads the state, not the news), and a closed canal on the
route of a ship at sea is also an important notification (rule 1: « Le canal de Suez est fermé jusqu'au … : le X
attendra devant »). ☰ → Scènes → « Événements du monde : scène / nouvelle »
(`KEYS.worldScenes`, `worldScenesOn` in `ui/scenes.js`; owner's pick 2026-11-30, "keep only the scenes concerning your
boats"): on « nouvelle », world-event scenes and the global freeze and thaw scenes are skipped, an event no longer
pauses the game (its chip and the newspaper are the announcement) and the freeze or thaw is a ❄ toast. Scenes about the
player's own ships, honours and offices are not affected. The opportunity column starts under the bar.
**The newspaper, « Le Perroquet bourré »** ("The Drunken Parrot", owner's name 2026-12-05; `ui/newspaper.js`, panel
`news`, rail button 📰 Journal): tab « La une », a newspaper page read when the player wants (nothing opens by itself):
date line, the latest world event of the last `FRONT_DAYS` (90) days in headline with its scene's picture stopped on one
frame (`EVENT_SCENES`, cached), its story and its "Pour vous"; then Concurrents (rivals' news, `RIVALS_MAX` 5),
Marchés (other world events with their "Pour vous", closing news, the big freeze or thaw, 4) and En bref (the player's
own news, odd news, ship show…, 6). Opportunities (`topic` 'opp': tenders, lots, aid calls, auctions) stay in their
column and port-by-port ice dates (`topic` 'ice') on the port cards: neither makes the front page (`frontWorthy`).
Tab « Archives »: every news item as a list (the old Journal). A teal diamond on the rail button says something new
reached the newspaper since it was last opened (`seen.news`, `hasUnread`).
Long explanations follow the same rule (owner's call, "all long paragraphs reduced"): one short line on screen, the
full sentence in its `title` tooltip. Decision dialogs keep the probability, consequence and way out on screen (rule 1).
Opportunity cards (`ui/opps.js`) follow the same idea: three or four lines (deal, nearest able ship with its type and
days to get there, deadline), buttons on the right, details unfolding on hover. They are the world news the player can
act on (owner's call: city tenders, bargain lots, dubious lots, a ship auction, emergency aid, prospecting leads), only
cards one of the player's ships can use, soonest deadline on top, × closes one. A card that stays on screen while no
ship of the player can serve it (each card builder returns `reach: false`: no able ship, or none in time) keeps its
frame and colour but its content is greyed (`.opp.unreach`, new-player review 2026-11-30) and it sorts after the
servable ones, before finished cards (`.opp.gone`). No "+N" and no muting (owner's call: it
is the news of the world): instead the world never has more than `OPPS.max` (5) open at once (`openOpps` /
`oppsFull` in `sim/trade.js`, read before any tender, lot, dubious lot, auction or disaster appears). Golden deals are
never announced (owner's call: discovered at the port); the ship sheet plays the coin sound (`gold`,
`sons/pieces-or.mp3`) and blinks the card the first time it shows (`goldenFirstSight`, `seenOpps['golden:id']`).
Rivals' `lotCommit` / `lotSold` toasts show only for a lot whose card the viewer saw or that it is heading for.

## UI map (`web/js/ui`)

| File | Role |
|---|---|
| `main.js` | app state, speed/pause, HUD, panel routing, `handleNotes`, autosave |
| `panels.js` | fleet, port (plaque from `portplaque.js`; « Navires à quai » lists every company's ships in port, yours first, in `.port-docked`, the focus a map tag of several ships opens), broker (used + new builds), office (company, finances incl. shadow lender, results, shippers), markets, help (« Comment jouer »: the goal, first steps, contracts and trade, controls in view, with how to read the ship tags in a port's name; the other themes folded under « Pour aller plus loin ») |
| `panel-ship.js` | ship sheet: contracts list, trade (buy/sell, financing, tenders), departure with risk lines, voyage, crew, equipment, log. Shared header on every tab (owner's call): picture with condition and fuel beside it, then the ship's status (« À quai à … », « En mer vers … ») as a blue pill on the row that ends with « À bord : … » (`.status-pill`, first item of `ordersRow`'s first row; alone on its row for rival or laid-up ships; owner's call 2026-11-30, it sat next to the name in v0.022), then one-liners (« Ordres » chips once unlocked, route, port services, short risk lines, full sentence on hover: `short` option of `riskLines` / `shadyLines` / `darkLines`). Contracts tab: the speed slider first (owner's pick 2026-12-05: `speedControl`, the same per-ship value `app.form.speed` as Appareiller; every contract's days, costs, profit and late risk follow it and « Accepter » plans the departure at that speed; a loading ship's « Modifier le départ » slider starts at its planned speed), then the contracts this ship can take, the Prospect card under them, then every other offer folded under « Hors de portée de ce navire (n) », each with its reason (open when none can be taken, so a player sees why). The full sheet (`shipDetails`: caption and pros/cons in view, radar and stat tiles folded under « Caractéristiques ») sits at the top of Appareiller; once a city is picked in the list, the « Cap sur … » departure card (with the speed slider, risks, ticks and « Appareiller ») opens right under that city's row, and moves when another city is picked (owner's pick 2026-12-05: no scrolling back up; `sailCard` in `departTab`, it carries the row's `data-search` so a search hides both). A ship loaded for a contract (fixed destination, no list) keeps the card at the top, sheet under it, or at the bottom of the first tab when there is no Appareiller tab (at sea, laid up, under orders). Appareiller list rows are `.sail-dest` (aligned columns, owner's pick 2026-12-04: flag, port name with its embargo badge, distance, trip cost in a fixed-width column; every other badge on a second line, right-aligned, `sailTags`); `.dest-row` is the buy dialog's destination grid, so never reuse it there (it overrode the Appareiller rows in v0.025) |
| `risk.js`, `piracy.js`, `shady.js`, `dark.js` | risk lines shown before decisions (rule 1) and decision dialogs |
| `payment.js` | collection window (accept / contest, denounce / stay discreet) |
| `salereceipt.js` | trade report window opened by « Vendre ici » (prices, verdict seal; cash sound on its Sell button), the verdict bars of the recent-voyages list, ☰ → Scènes → « Vente au négoce : bilan / en un clic » (`KEYS.saleReceipt`) ([06](06-trade-tenders-finance.md)) |
| `parcelpay.js` | cash in hand for a delivered parcel (scrap of paper with no receipt, burnt on « Empocher ») or dark job (envelope in the dark window); cash sound on its button; ☰ → Scènes → « Paie discrète » (`KEYS.parcelPay`) ([11](11-grey-black-trade.md)) |
| `opps.js` | persistent opportunity cards (tenders, bargain lots, dubious lots, ship auction, aid, prospecting leads) |
| `worldnow.js` | « En ce moment » in the top bar (`initWorldNow`, `stepWorldNow` from the main loop): one still chip per thing in effect (`worldNow`), ships touched by a closed canal (`canalShips`, also read by `alerts.js`) |
| `newspaper.js` | the newspaper « Le Perroquet bourré » (panel `news`: front page and archives, `newspaperPanel`), what makes the front page (`frontWorthy`), the rail diamond (`hasUnread`) |
| `auction.js` | the auction room opened by the auction card: the ship, its value and resale, bid by bid against outside buyers ([07](07-ships-crew-equipment.md)) |
| `rivals.js`, `plots.js` | Rivals tab of the domination medal (takeover, attacks, parries), shady-deal UI (« La Mafia », EN "the underworld") |
| `victory.js`, `codex.js`, `standing.js` | victory panel opened by the four medals under the side rail (`.vic-rail`, see [15](15-victories-honours.md)), trophies, victory guide, monthly trust/virtue summary |
| `alerts.js` | important notifications panel |
| `gauge.js` | ship gauges: graduated fuel tank and hull bar marked at the thresholds, with captions and hover details (ship sheet header, fleet rows, Port call pump; [07](07-ships-crew-equipment.md)) |
| `tech.js` | technology race on screen: the January ship show (`techShowDialog`), the generation strip and build-option chips of the Neuf tab ([07](07-ships-crew-equipment.md)) |
| `route.js` | `routeChip`: a trip's destination and dates in one line (flag, port, arrival or "≈" estimate, deliver-by date marked when probably late), used on the ship sheet instead of burying them in a sentence |
| `orders.js` | standing orders on the ship sheet: Orders row, regular-line tick on the Set sail card, captain's limits dialog, take-back confirmation ([08](08-voyages-routing-ice.md)) |
| `screens.js`, `homebonus.js` | title, new game (home-port picker with perks), end screen |
| `gamemenu.js` | the ☰ menu (top-bar button, also Android back), owner's pick: tabs at the top like the panels, ⚓ Partie (save, load, export, auto-pause, parcel offers), 👁 Affichage (interface size "Taille", animations, ship pixels, map style, real-time night on the map; the eye is drawn as a brass spyglass in the icon font, 🔭 being the confirmé crew), 🎬 Scènes (owner's pick 2026-11-30, the credits clapperboard: event scenes "Illustrations", then one row per scene a player can swap for a discreet line: world events (with the big freeze and thaw) or a chip and a newspaper item without pause, rival ship scenes or a newspaper item, crew point scenes or a newspaper item, broker alert scenes or a notification; with Illustrations off those rows are greyed and inactive, since every scene is off; `sceneRows`), 🔊 Son (the four volume sliders, `SOUND_ROWS`), 📖 Aide (how to play, guided tour); the language button in the corner (`langToggle` from `screens.js`, as on the title screen); Menu principal and Reprendre at the bottom. Settings switch in place on the game's `.seg` selector and the menu stays open; the action buttons close it, then act. Pages are stacked in one grid cell (`visibility`), so the card keeps the tallest page's height on every tab. A new setting is one `choice(…)` row in the tab that fits; a new optional scene goes in Scènes. Opening pauses; Reprendre restores the speed |
| `map.js`, `mapships.js`, `waters.js` | world map canvas, ship sprites (side view; the turned views are in `mapheading.js`), national waters. Port dots (owner's pick): a cream dot ringed in ink, no colour (never mistaken for a company, readable on sea, land and at night); dot and ring grow with the port size and giants get a second ring (`PORT_DOT`, `portDot`, also used by the home-port rings); embargoed ports keep the red glow and ring; big ports' names are a little larger and bolder (`CITY_BY_SIZE`). Storm labels round the force (it decays by fractions outside the tropics). Ice (frozen seasonal ports and the Northern Sea Route in winter): the frozen routing cells (`iceMask`, rebuilt only when a place freezes or thaws) are drawn by `mapice.js` on the base layer, under the night, and their ice-blue outline on a white frost rim along the edge with open sea: marching squares on the cell centres, smoothed, never along a coast (the routing coast cells count as ice; the permanent pack north of the Arctic corridors does not, so the passage's northern edge is outlined) (`iceEdge`, `iceShore`). Layers: the base (sea, land, port dots) and the port names are cached and redrawn on a view change; every frame draws zones, routes and ships, then lays the port names over the ships, then the docked-ship tags' activity badges, the selected ship (ring and stencil name) on top. Port names are placed biggest ports first, on their `LABEL_PLACE` side or the first free side, and a small port with no room waits for a closer zoom. Port statuses (owner's pick 2026-11-30, rule 1, `portmarks.js`): a port that is frozen, embargoed, on a fragile coast, hostile (a gang's grudge against the viewing company), on strike or closed to tankers after a spill gets a thin solid line under its flag and name, one clear colour per status (frozen blue, embargo red, fragile coast green, gang black, strike mustard, spill ban slate grey; owner's calls: solid lines only, dashes and dots hurt readability, and the colours of the markers), one more thin line stacked right below for each other status, touching with no gap (owner's call: no stray pixel row between them; not a split bar; `MARK`, `marksBelow`). Such a port is placed right after the selected one and always keeps its name, so the mark never vanishes when zooming out. Hovering its name or dot with the mouse shows one tag per status, stacked with no card behind them (owner's pick, the round 2 tag look): a white box bordered in the status colour, its drawn marker (snowflake, scales, coral, fedora, picket sign, oiled gull) in light ink on a filled square of that colour on the left, then its key word in capitals in the same colour, nothing more (owner's call: long text stays on the city page, which states each status with its date and effect). The names layer is redrawn when any status changes (`marksKey`). These replaced the ❄ / ⚠ / ☣ glyphs over the dot, the "grève" pill and the ⚖ before red embargoed names (a friend could not decode them). Docked ships (owner's pick 2026-12-05: at world zoom the nearest water wide enough for a hull was often far from the port, Rotterdam's ships off Norway) are no longer drawn on the water. Ships in port make tags at the outer end of their port's name, one per company (`dockedGroups`: yours first, then rivals in company order), at every zoom (owner's call: a rival ship must never vanish when it docks), so a port with docked ships always keeps its name. The tags are part of the label box, so placement keeps neighbours clear. Yours: a pill in your company colour with a white rim and a thin ink line (light colours stay readable on the cream land), the 🚢 of the icon font, the count when there are several (ink on light colours, `emblemInk`), and on its corner the badge of the most urgent activity (`URGENCY`: waiting for orders, held, at work, departure planned, laid up; the waiting ripple moves). A rival's tag is the same pill in its colour at `RIVAL_TAG_K` (0.82) of the size, with a thinner rim and no activity badge. Ports with your ships are placed right after the ports with marks, then ports with rivals' ships (`tagSize`, `drawTag` on the names layer; `drawTagBadges` every frame over the names). The names layer is redrawn when any ship docks, sails, is bought, sold or changes owner, even paused (a key of the docked ships in `frame`). Clicking a tag (`tagAt`), yours or a rival's: one ship opens it; several open the port page on its "Navires à quai" list (your ships first, focus `port-docked`). The selected docked ship rings its tag and shows its name beside it, and "Centrer sur la carte" flashes the tag (its port when the port is just off screen). `atSea` (land as drawn, quarter-resolution mask anchored to the world) now only serves the ambient waves. Sizes (`mapSize()` in `mapships.js`): ships ×`MAP_SHIPS`, port names `CITY_PX` px at 1920 × 1080, both × `uiScale()`, like the other map text. Fine pixels redraw the sprite with more pixels; chunky blocks go from 2 to 3 screen pixels, never more. Ships grow with the map zoom (owner's pick 2026-11-30, option A "pixels double", `shipZoom`): the same sprite with its pixels ×1, ×2 then ×3 (`SHIP_ZOOM_MAX`), at sea, by the square root of the zoom rounded (×1 up to 2.25 times the world-view zoom, ×2 up to 6.25 times, ×3 beyond), so blocks always stay whole screen pixels; the click radius grows with it. This zoom step multiplies the chunky blocks too (the 3-pixel limit holds at ×1). Zoom-out limit (`minScale`): the whole world height (85° N to 60° S) on any screen, at most two turns of the world wide. On a screen wider than about 2.5:1 (32:9, two 1080p screens side by side) the world is then wider than the screen and repeats at the sides like an online map (owner's pick 2026-11-30): land, waters, ice and zones loop their copies (`copies`), and everything drawn at one point of the world (ports and their names, ships, routes, badges, flashes, the night's port lights) is drawn once per visible copy through `eachCopy(fn)`, which shifts `toScreen` by one turn of the world each time (`shiftX`). On every usual screen (16:9, 16:10, 21:9) a turn of the world is wider than the screen and `eachCopy` runs once with no shift. `shipScreenPos` holds one entry per copy, so a ship can be clicked on either copy; `tap` matches ports on the copy nearest the click; a click anywhere on a port's name (flag, name and status lines, `labelBoxes` via `nameAt`) opens that port's panel like its dot (owner's ask 2026-11-30), unless a ship sits right under the pointer, and the mouse shows the click cursor over a name or dot; docked-ship tags are placed per copy like the names |
| `portmarks.js` | port statuses on the map (see `map.js`): `portMarks` (state, port, viewing company → statuses, top line first), `marksKey`, `marksBelow`, `drawUnderline` (the stacked thin lines), `showPortTip` / `hidePortTip` (the hover tags, a `.game-tip.port-tip` holding one `.port-tag` per status: marker square and key word) |
| `mapice.js` | the seasonal ice on the map (owner's pick 2026-11-30: whiter and textured, the snowfield with pressure ridges, chosen over cracked floes): near-white (`ICE.alpha`) over the sea, cut cleanly by the drawn coast (the classic map draws it before the land; the painted and pixel maps cut the land out of it), with a texture anchored to the world: wind-packed snow (pale-blue drifts, fine grain) and rows of small pointed ice blocks lit from the north-west (`snowTile`, colours `INK`), never like the sea's waves. Its size follows the zoom in steps of ×2 (`ICE.tile` at 1920 × 1080), the two nearest steps blended into one tile (`blendFor`, `ICE.fade` steps, kept once made), so it grows with the map and never moves by itself. The pixel map gets the same texture in five flat colours (`PIXEL_INK`) on its own pixel grid (`pixelSize`), without the blend. Mask (`iceSheet`): the frozen cells, spread under coastal routing cells that touch no open sea (`ICE.shore` passes, so no blue strip stays along a shore), smoothed ×`ICE.sheet` and thresholded (`ICE.edge`, slightly outside the outline so the ice passes under it). Outline: `ICE.outline` 2 px over `ICE.frost` 4.5 px, × `uiScale()` (owner's call: dark blue did not read as ice). Cost: made once (the texture the first time ice shows, the mask at each freeze or thaw), then one layer of a few flat passes on the latitude band that holds ice, only when the base redraws (nothing when the band is off screen; the old pale fill was redrawn every frame). Waves stay off the ice (`onIce`). Decoration only: the simulation never reads it |
| `eggs.js` | name easter eggs (owner's pick 2026-12-05: cosmetic only, never money, odds or records, so no name becomes a must; famous names welcome, answered with the game's own words, sounds and touches, never a line, picture or sound of the work, nothing from Nintendo; every recognised name first plays the found-secret chime `sons/nom-reconnu.mp3`, sample `secret` in `audio.js`, then the egg's own sound; data and how to add one in `data/eggs.js`, `EASTER_EGGS` with `kind` ship / company / captain, `comboFor` for a ship and its captain). Players' ships, companies and captains only, and no egg is a name the game gives by itself (`data/names.js`, `SHIP_NAMES`, `CAPTAIN_NAMES`). `shipNamed` (✎ rename on the ship sheet): a line (« Mobilis in mobili. », « Appelez-moi Ismaël. »…), the egg's sound, a brief in the newspaper for « Titanic »; `captainNamed` (Équipage tab): a line, a combo line for Nemo aboard the Nautilus and Achab aboard the Pequod; `companiesNamed` (new game): a line and a day-one brief for « Compagnie des Indes » and « Port d'attache »; `searchQuip`: « Rien à déclarer, en effet. » under a search that found nothing (patrol toast and scene, `main.js`); `cashQuip`: captain Flint's parrot at every cash-in (contract, `payment.js`, and trade sale, `panel-ship.js`); `eggsDaily` (once a game day, `main.js`): captain Fogg's wager, a lap of 360° of longitude in one direction within 80 days (`wager`), progress in `ship.fogg` (saved, once per ship), toast, log line and brief; `eggDue`: a departure sound with `every` plays on the first departure after the christening, then every N departures (ship's trip count `st.n`; christening remembered for the session): Black Pearl's laugh and the Enterprise's and Millennium Falcon's six-shot laser salvo replace the horn 1 departure in 10, the Phalanx's « Pour l'Empereur ! » follows it 1 in 20 and at the christening (owner's Suno voice, one English take for both languages; the game's fanfare if the file is missing); Serenity says its line at the christening (two takes, fr / en) and a company named Valve at the new game (one English take); `sailAsk`: a company named « Microsoft » is asked « Voulez-vous autoriser le … à appareiller ? » before every departure given by hand (Set sail button in `panel-ship.js`; standing orders sail without asking), with « Oui, ne plus demander » for the session (rule 2). Voice files (`voice` on an egg) come in two takes, `<file>-fr.mp3` / `<file>-en.mp3`, played in the player's language |
| `mapeggs.js` | map touches of the name easter eggs (`map` in `data/eggs.js`), drawn in the ships-at-sea loop of `map.js` with the ship and again with the selected ship, on the ship's own pixel grid (`k` returned by `drawMapShip` / `drawHeadingShip`), so every view and both styles work (touches cached per ship and captain name: the loop runs every frame): hollow bubbles rising under the Nautilus when it moves (rings, so they never read as wake foam), St Elmo's fire on the Hollandais volant's masts on the night side (`isNight`), the Bateau ivre bobbing and zigzagging by whole pixels (`swayOffset`; clicks keep its true position), a white sperm whale that surfaces, blows and dives beside the Pequod or a ship with captain Achab every ~42 s of animated time (16 s with both, `WHALE`; open water only, `map.atSea`), a four-point gold twinkle on the Argo while it carries a golden deal; owner's second list (2026-12-05): a green ghost halo under the Hollandais volant day and night, more Nautilus bubbles, a pixel jolly roger on a short mast flying toward the stern (Black Pearl, Going Merry, Thousand Sunny, captain Luffy), light caramel cola bubbles behind the Thousand Sunny at full speed (never dark brown: reads as a leak or a spill), a reactor glow and jet at the stern in the egg's `glow` colour (Phalanx, Serenity, USS Enterprise, Millennium Falcon), snowflakes around captain Elsa's ship, a big golden aura with pixel flames around captain Goku's, Vegeta's or Gohan's ship at full speed. Halos (`halo`, `aura`) go under the hull (`drawEggUnder`, before the ship, sized from the previous frame); the stern and the pace come from `drawShip` (`half.dir`, `half.pace`; turned views: `headingDir` in `mapheading.js`). Design coordination's flags (2026-12-05): no pulsing ring, no faded hull (both read as game signals). Docked ships aren't drawn, so the touches show at sea only; ☰ → Animations off: only the still ones (halo, St Elmo, twinkle, flag, reactor, flakes) |
| `mapheading.js` | ships at sea facing their heading (owner's pick 2026-12-04: both views, the player chooses): ☰ → Affichage → Navires sur la carte (key `pda-map-ship-view`, the row under Navires): De profil (the side view of `mapships.js`, east or west only), Trois quarts (camera 30° above the sea, 8 headings) or Du dessus (camera 62°, bridge and funnel still standing, 16 headings) (`MAP_SHIP_VIEWS`, `VIEWS`: pitch, headings, beam and height exaggeration). New players start in De profil (`DEFAULT_VIEW`, owner's pick 2026-12-04: the side view is still the easiest to read); the two turned views are options. No hand drawing per heading: each `SHIP_ART` key (future generations included, `artKey`: X-bow hull, wing sails, hydrofoil legs, hover skirt) becomes a small voxel model with the same measures and colours as the side view (`shipDims`, palette exported by `mapships.js`), rendered pixel by pixel for the heading nearest the ship's screen heading (`screenHeading`: the map stretches longitudes by 1/cos lat), never a rotated image, so the pixels stay crisp in both ship styles; own ships keep their light outline (docked ships are a tag in the port name, see `map.js`). Sprites are cached per view, style, size, model, colour, load and heading (`headingSprite`, about 3 to 5 ms the first time). Pace (`paceOf` in `mapships.js`, relative to the ship: eco as soon as the speed earns slow-steaming virtue, `slowShare` > 0, under 95 % of its service speed; full at the top of the slider, its max speed rounded to the half knot) reads in all three views: eco a short pale stub with no white foam and no smoke, service a white wake (and a V in the turned views) with light grey smoke from zoom 10, full a long wake (twice the service one), a bow wave and spray and fuller grey smoke seen at every zoom. Black smoke (owner's pick 2026-12-04: old and damaged ships must show) at every zoom and every pace: `sootOf` = 1 for an old ship (over 20 years, where `inspectionThreshold` rises) or a worn one (under its inspection threshold), 2 for a damaged one (under `SLOW_BELOW`, thicker and darker); `smokePlan` gives both views the same puffs. The foam breaks into irregular clumps, never regular dashes (routes are dashed). Electric ships have no funnel: their full speed shows in the wake only. With Animations off the wake stands still |
| `mapstyle.js` | map styles (owner's pick, ☰ → Affichage → Style de carte, key `pda-map-style`, Classique by default, the row just above the night, its six choices on a full-width line under the name and named like the Ships row: Gros pixels, Pixels fins): Peinte, a sea chart (depth in four flat bands with darker band edges, a water line drawn off the coast, cream land with a light tint of the natural colours and a three-tone relief wash, paper grain, dashed borders, vignette and a compass rose set where no port, port name or sea name falls under it) Gros pixels (`pixel`: dithered flat colours on a grid of `pixelSize()` screen pixels, land by natural zone, foam along the coasts, sea bands, dotted national-water edge), Pixels fins (`fine`, owner's pick 2026-12-02: pixels half the size, `pixelStyle()` covers both; land in six fixed land types, each one colour with a lit, flat and shaded tone from the relief, a dark one-pixel coastline, foam then a pale shallow ring, five sea bands, borders as two dark pixels in three), Papier découpé (stacked paper sheets: sea sheets by depth with soft shadows, land a thicker card casting its shadow on the sea with a light cut edge, one card colour per land type, forest a raised card, embossed by the relief, dotted borders, paper fibre) and Politique (owner's ask 2026-12-02: one colour per country, alliance members in tones of one family from `data/alliances.js`, real trade blocs plus the game's embargoed countries in grey, countries outside any bloc in muted colours, neighbours never share a tone; disputed territories neutral, pale and hatched with dashed edges, the atlas convention (owner's ask 2026-12-02: the map takes no side): Natural Earth's breakaway and disputed areas layer (`LITIGES`: Crimea, Donbas, Kashmir, Aksai Chin, Arunachal Pradesh, Western Sahara, Northern Cyprus, Somaliland, Abkhazia, South Ossetia, Transnistria, Golan, Kurils…, minus Nagorno-Karabakh and Sabah) plus Kosovo, Taiwan and Palestine (`DISPUTED`); pastel so bright colours stay the companies'; neutral sea, as its tints carry rules; white and fine ink borders). One colour = one land type on Pixels fins and Papier découpé (owner's feedback: shades of green must mean something): forest, farmland and grassland, dry grass and scrub, desert, tundra, ice and snow (`milieu()` in `maptiles.js`, thresholds `MIL`), and relief only lights or shades a colour. Those two styles and Politique show their key under the style row (`mapKey`, `.menu-key`). Only the ground changes: ports, names, zones, ice, routes, ships and night stay the map's (sea names take `SEA_INK`; zone outlines get a light rim and a stronger tint so rule-1 zones read as well as on the classic map). Textures in `web/cartes/`, loaded only when a style is picked (the classic map draws until they arrive). The ground is computed pixel by pixel (`maptiles.js`) in world-anchored tiles of 512 screen pixels, painted off the game loop by background workers, so zooming and panning never stutter, and handled like an online map (`TILES`): while the zoom moves, tiles at fixed steps (`STEPS`, a whole number of tiles per turn of the world, each about √2 times the last, so one tile serves every copy of the world) are stretched to the zoom; once the zoom has rested `TILES.settle` ms, the tiles at the exact zoom are painted and swapped in all at once when the whole screen is ready, then a ring of tiles around the screen for panning. Under everything, the whole world at the smallest step that fits the fully zoomed-out view stays cached, so the map is never torn and never shows the classic map after the first second. Up to three levels are layered, the closest to the zoom on top; a tile that arrives redraws the base only when it changes the screen. Cache: at least 128 tiles, or three screens (ImageBitmaps, closed when dropped). Without workers (old browser, file:// page) the page paints the tiles itself within a 12 ms budget per frame, as before. Decoration only: the simulation never reads it |
| `maptiles.js` | painting of one tile of any map style (`paintTile`, fed by `mapstyle.js`): no page and no map, only the job (zoom, tile, screen density, interface size, detailed coasts) and the textures (`TEX`, `NEED`), so it runs in a worker or on the page. The political style's country outlines and disputed areas (`data/countryshapes.js`, 260 KB, rebuilt by `tools/build_countryshapes.mjs` from world-atlas and the Natural Earth disputed-areas GeoJSON) load on its first use (`styleData`, `hasStyleData`); each country is stroked thick then filled, clipped to the game's coastline, so simplified outlines still meet the coast. Palettes: `FINE`, `PAPER`, `POL`; key: `mapKey`. Land and coasts are split into boxed rings and 48-point stretches (`shapes`, `tilePath`), so a tile only strokes what touches it |
| `maptiles-worker.js` | the background worker of the map styles: fetches the textures its style needs, gets the national-water layer from the page, paints the tiles `mapstyle.js` asks for (one at a time, most urgent first) and sends them back as ImageBitmaps. Up to `TILES.workers` (3, the processor's cores minus two), stopped when the classic map is picked; an error switches back to painting on the page |
| `mapambient.js` | map ambience (owner's picks): the real-time night, an option (☰ → Affichage → Nuit à l'heure réelle, key `pda-map-night`, off by default) drawn from the computer's clock, not game time (a game day lasts 8 s, the night would flicker): a veil over sea and land under the names, ports and ships, warm port lights, country names with a light outline, the base redrawn every minute (`NIGHT`); on the night side the ships' dashed routes get a cream rim and full company colour (owner's ask 2026-11-30, `nightRoutes`: an overlay layer masked by `nightMask`, the night at full strength, fading through dusk, so day-side routes keep their look); waves that appear and fade on the open sea, never near a coast nor on the ice, under everything on the overlay, only while ☰ → Animations is on (`WAVES`); on the pixel map a small crest snapped to its pixel grid. Decoration only: the simulation never reads it; `isNight(lon, lat)`: is that point on the night side, with the night shown (same threshold as the veil; the Hollandais volant egg) |
| `portplaque.js` | the port plaque in the port panel's head, right after the name (owner's pick): the port backlit in the intro's sunset colours (`SKY`, `SEA`, `DARK`, `LIT` exported by `intro.js`; same family as the crew icons). Left: the size, from the lighthouse (small) and the intro's harbour (medium) to cranes, container gantries and the city's towers (giant), the sky darkening as ports grow. Right corner: can I repair here? (`PORTS[].repair`) empty sea, boat on a cradle, ship on blocks, gantry over the dock; welding sparks mean repairs. Cut-corner plaque, so it is not taken for a round crew seal or a victory medal. It replaces the Size and Shipyard tiles; the words show on hover. Drawings cached per size × yard |
| `scenes*.js` (ships from `sceneship.js`, office from `officescene.js`), `pixel.js`, `shipart.js`, `futureships.js`, `trophyart.js`, `logos.js`, `flags.js` | art (`logos.js` = company emblems, shipowner-flag style; `futureships.js` = the look of new ships by generation, drawing keys `type@n/s/e`, doc [07](07-ships-crew-equipment.md)) |
| `brand.js` | game logo (owner's pick): master anchor `anchorShapes`, sunset-anchor seal, sea-chart plaque with the name in Stardos Stencil (`brandTitle`); title card, intro, credits, app icon and Steam assets (`tools/brand/render.mjs`). Not the « Ancre » company emblem in `logos.js` |
| `tooltip.js` | the game's own tooltips: replace the browser's, read any element's `title` (nothing to change elsewhere), shown after 200 ms on hover or a long press on touch, positioned with `localRect()` / `viewport()`. Touch screens (tablet test build, 2026-12-01): `longPress(el, start, end)` is the hover of everything that is not a tooltip, for touch and pen only (the mouse is never affected, desktop unchanged): `start` after the same long press (return `false` if there was nothing to show), `end` at the next touch anywhere, a tooltip opened by the same press wins, and the click that follows is swallowed. Uses: a port name on the map shows its status tags above the finger (`pressAt` in `map.js`, the lifted finger does not open the port); a contract card, a best-outlet row or a destination row draws its route on the map until the next touch (`pressRoute` in `panel-ship.js`, `app.hoverRoute(route, { press: true })` so the mouse events the browser fakes for a finger do not erase it). Opportunity cards open with a tap on the card, outside its buttons (`opps.js`), and an office honour shows its card on a tap through focus (`officeroom.js`); their hover handlers now listen to the mouse only |
| `grade.js` | the one graded scale (rising bars) used by every 1–5 rating (ship roles, discretion) |
| `officepx.js`, `officeroom.js` | the company office in fine pixel art (ships' style), painted as the background of the Office panel on every tab: one window view per level, brass level plate, clickable jukebox, trophies, misdeeds and deed medals drawn smooth from `trophyart.js` at screen resolution on a separate layer (`hi`, options `S`: screen pixels per art pixel, `smooth`); the tab content is a sheet sliding over the room (`def.room`, `def.mount` in `renderPanel`). Wide room (owner's pick): when the panel holds `WIDE_W` (480) art pixels, each level spreads its furniture in groups (`WIDE[tier].g`, shifted with `at()`) and adds a sloped deeds vitrine (`deedCase`, medals lying flat, `SLOTS_WIDE.tilt`) plus one piece of flavour per level (workbench, chart corner, drinks sideboard, aquarium; level 4 has its own wide room); narrower panels keep the 320-pixel room. Small plaques under each case (`plates`: Hauts faits, Trophées, Méfaits; paper at level 1, steel at level 5, dark for misdeeds) and a hover card per honour (`spots`: the drawing large with its name and line, placed above the item or beside it, never outside the room) are laid over the room by `officeroom.js` |
| `audio.js`, `sounds.js`, `jukebox.js`, `intro.js`, `credits.js` | sound, music, intro, end credits. End credits (owner's picks 2026-12-01): scene extracts carry no scene name, only the player's own figures on the first few after a game; each fades in, drifts slowly upward and fades out (`CLIP`, `FADE`, `DRIFT` in `credits.js`, no drift with animations off); the title-screen link « Générique et crédits » appears only once the player has finished a game (victory or time limit: `markGameFinished` / `creditsUnlocked` in `profile.js`, key `pda-game-finished`; always shown with `?dev`). Volume sliders in ☰ → Son (`SOUND_ROWS` in `gamemenu.js`: general, music, ambience, effects; zero mutes the track). Name easter eggs: sounds of `data/eggs.js` (ship names that play a sound on christening, departure or arrival; « Titanic » rings three bells when it sails for a winter port, `HOME.winter`; player ships only; files in `web/sons/oeufs/`, a synthesized fallback otherwise; see `eggs.js` below) |
| `motion.js` | interface motion (owner's picks, "mechanical but smooth"): panels slide out from under the rail like a drawer and stop firmly (the old panel slides back in first), a brass bar sweeps a new tab in below the part shared by every tab (Office picture, ship header; the underline slides), dialogs are stamped onto the map with a small jolt and a soft synthesized thud (`stamp` in `sounds.js`, effects volume; drawer and wiper stay silent). The collection receipt, shown after nearly every delivery, keeps the stamp and thud without the jolt (`dialog({ shake: false })`, owner's call: the jolt stays for rare dialogs such as ice, takeover, blacklist). Only opening, closing, switching panel or tab animates, never the 1.2 s refresh; nothing moves when the player turns animations off (☰ → Animations, `animationsOn` / `setAnimationsOn`, key `pda-animations`, on by default). The game ignores the system's reduced-motion setting (owner's call: Windows animation effects were silently hiding every motion), and every former `prefers-reduced-motion` check reads `reducedMotion()`: map flags, map ship wakes, the animated big pixel ship, intro, credits, and CSS through `html.no-motion` (`applyMotionClass`). Timings in `MOTION` |
| `scale.js` | interface size: one reference format, 16:9 at 2560 × 1440 (owner's pick); the code counts in 1920 × 1080 px and the page follows the screen (CSS `zoom` on `<html>`, factor `uiScale()` = max(`MIN` 0.75, min(width / 1920, height / 1080)) × the ☰ menu size: Petite 0.85, Normale 1, Grande 1.15, Très grande 1.3; 2560 × 1440 → 1.33, 1280 × 800 → 0.75). Every 16:9 screen sees the same picture; on 16:10 or ultrawide the interface keeps the size of the 16:9 that fits, anchored to the edges, and the map fills the rest (no black bars; on 32:9 the map repeats at the sides, see `map.js`); dialogs and scenes are centred cards of bounded width. Rules: viewport units in `style.css` go through `--vw` / `--vh`; screen coordinates (`clientX`, `getBoundingClientRect`, `innerWidth`) are converted with `localRect()` / `viewport()` before setting a CSS position; a canvas inside the zoomed interface counts `pixelRatio()` device pixels per CSS px (`pixelship.js`); the map and the intro canvas are `.unzoom` (drawn 1:1 in screen pixels, the map reads `uiScale()` for its own sizes). Event `uiscale` on `window` when it changes |
| `panelsize.js` | side panel width (owner's pick): about 40 % of the screen by default (`--panel-w`, clamp 560–820 px), and a brass drawer pull on its left edge to drag it wider or narrower (the map keeps at least 420 px, and the panel never gets wider than on a 16:9 screen of the same height: `maxWidth`, so on 32:9 it stops at about 1,400 px at 1080p instead of stretching over 3,000 px; a remembered width beyond that is cut back on load); the ship picture at the top of the ship tabs (`.ship-hero-art`) stops growing at 680 px and centres with its gauges, so a wider panel gives the room to the lists; the width is remembered (`pda-panel-w`), a double-click restores the default. The Office opens wider for its room (`body.room-open`, `--panel-room-w` 1180 px, its own remembered width `pda-panel-room-w`). The pull hides while the drawer slides in (`gripAfter`). Toasts follow `--panel-cur` |
| `boss.js` | boss key (owner's call): `A` hides the game behind a bare world map (`html.boss` hides every element but `#map`, `MapView.setBare` drops ports, ships, routes, zones and ice), stops time (the main loop only draws the map), hushes sound (`AudioManager.hush`: the song resumes where it stopped, even if the window comes back to the front meanwhile), holds toast timers (`holdToasts` in `dom.js`), swallows every other key and titles the window "Carte du monde"; `A` again restores speed, panels, windows, toasts, volume and map view, instantly and without the pause bell. Ignored while typing, with Ctrl/Cmd, during the intro and the credits |
| `profile.js` | player profile, shared by every save (today: jukebox unlocks). A track unlocks when heard, or as soon as a save reaches its milestone (`earnedTracks` in `jukebox.js`: office reached, net worth peak in `history`, brush with bankruptcy (net worth under 5 M$, banker warning, ship seized by the bank), blacklist, victory alerts, game over), checked on load, once per game day, and once over all save slots. Stored through `storage.js`, the one place to change when the desktop build moves to files |
| `shipnames.js` | every boat name in Stardos Stencil (owner's call), including inside sentences: after translation, known ship names (fleet, broker, cumulated over the session) are wrapped in `span.nm` inside a `span.nm-text[data-no-tr]`; skip an element with `data-no-name`. The pass runs inside its MutationObserver callback, before the screen is painted (its observer is created after i18n's, so the text is already translated): deferred to the next frame (up to v0.022), every panel or opportunity refresh showed one frame of bare names, then the stencil at 1.06 em, and the ship's name flickered. On the map (canvas, `map.js` `label`), only the selected ship shows its name, in 15 px stencil × `uiScale()` (owner's call). The same pass makes every city name clickable (owner's call): French and English port names (plus « Havre », « Pirée » after au/du) become `span.city[data-port]`, green underline on hover; a click (capture phase, so a list row does not open) calls `app.focusPort` → `map.flashCity` (the map glides, zoom kept, when the city is off-screen or hidden by a panel, then a green halo and rings like `flashShip`'s gold ones) and a sonar `ping` (`sounds.js`, one clear note and its echo; `focusShip` plays the same one, owner's call). Not in action buttons (`.btn`, `.chip`, `.icon-btn`, `.opp-port`), links, labels or the title screens (`#screen`); `data-no-city` opts an element out. Company and captain names are matched first and left alone (a captain Valdez is not a link) |
| `guide.js` | guided tour (keep `data-guide` markers); its opportunities bubble explains city tenders only, each card tells the rest on hover |
| `i18n.js` | English: every French text node, tooltip and map label is translated as it reaches the screen (`tr`, dictionary `i18n/en.js`). Known names (ships, companies, captains, shippers) are untranslatable tokens, also when a name alone fills a text node or a pattern slot (a ship « Mistral » stays « Mistral », not the wind). French: the same observer runs `frenchGrammar` on text nodes and tooltips, so templates stay plain (`à ${port}`, `du ${ship.name}`) and the screen reads « au Havre », « du Pirée », « de l'Albatros », « L'Armen »: à/de + Le/Les → au/du/aux/des, du/au/de/le/la + vowel → de l'/à l'/d'/l' (h stays aspirated, Y elides only before a consonant: « d'Ys », « de Yokohama »). The original text is kept so a switch to English translates what the code composed. Never pre-contract in a template |
| `save.js` | save slots (through `storage.js`), export/import, `migrate` on load; `main.js` `autoSave` warns once if the autosave fails. The ☰ menu's Sauvegarder and Charger dialogs show each slot with its in-game date and companies, like the title screen's Charger une partie, and an empty slot reads « vide », so a save is not overwritten by mistake (`slotButton` in `gamemenu.js`) |
| `storage.js` | the only module that touches localStorage: every key in `KEYS` (original names kept), guarded reads and writes |

## Tests and tools

See the "Balance tools" section of `CLAUDE.md`. `npm test` = routing + 3-year sim (correctness)
+ `tools/i18n-check.mjs` (English version: no French text left, from the code, glued fragments or a simulated game)
+ `tools/icons-check.mjs` (every emoji in the code has a drawing in the colour icon font `web/fonts/pda-icons.woff2`,
built from `tools/icons/` by `node tools/icons/build.mjs`, or is listed in `TEXT_GLYPHS`)
+ `tools/i18n-screens.mjs` (the same on screen: a game played in English in a hidden browser, every panel opened);
`npm run balance` = fleet + strategies (final balance pass only). `npm run build:world` regenerates
map, countries and distance tables. To measure what a change does to players, compare versions with
`tools/balance/compare.mjs` (see `docs/balance/README.md`).

`npm test` and CI also run `tools/code-check.mjs` (code rules: storage, formats, dead code, see `docs/code-health.md`)
and `tests/saves.test.mjs` (every save in `tests/saves/`, made by a released version, loads and plays on).
