# Code health: rules that keep the code consistent

Many threads change the same files. The code review of 2026-11-28 found what that leaves behind:
- copied helpers (the same number formatter written a dozen ways);
- settings stored from 11 files;
- dead functions;
- old saves upgraded in two places with no test;
- two drawing styles side by side.

These rules stop it from coming back. The mechanical ones (✓) are checked by `node tools/code-check.mjs`.
It runs in about ten seconds (`--fast` skips the load test of rule 8: about five), and `npm test` and CI run it on every PR. The tool prints the
file, line and rule.

## How the screen code is cut (2026-12-29)

One file per subject, so that two threads rarely open the same one, and a header in each file that says what is in it. Start from the table that
names the others, then go straight to the file:

| To change | Open first | Then |
|---|---|---|
| What the player is told (toast, film, window, sound, pause) when the simulation sends a notice | `ui/notes.js`: its header says where each `kind` lives and how to add one | `ui/notes-ships.js`, `-offers`, `-office`, `-rivals`, `-shadow`, `-world`; shared pieces `ui/notekit.js` |
| When time stops, and starts again | `ui/pause.js` | the queue of films and windows `ui/popups.js` |
| A page of the side panel | `ui/panels.js`: the table `PANELS`, one line per page | `ui/panel-fleet.js`, `-port`, `-broker` (second-hand), `-orders` (new builds), `-office`, `-markets`, `-victory`, `-help`; shared pieces `ui/panel-kit.js` |
| A ship's sheet | `ui/panel-ship.js`: its header maps the tabs | `ui/panel-ship-head.js` (top, on every tab), `-contracts`, `-trade`, `-sail`, `-crew`, `-yard`; shared pieces `-kit`, `-tags` |
| A victory's page | `ui/victory.js`: header, race, honours | each rival for sale `ui/companylot.js`, the offer `ui/companyoffer.js`, claims and notices `ui/rivals.js`; the three other roads `ui/roadlot.js`, its stunts `ui/stunts.js`; pictures `ui/quays.js` (moving), `ui/stuntart.js`, `ui/gangrooms.js` (still, `ui/stillpic.js`); chart `ui/worthchart.js` |
| Buying a ship, new or not | `ui/shipbuy.js` | `ui/panel-broker.js`, `ui/panel-orders.js` |
| The loop, the top bar, opening and redrawing a panel | `main.js` | rules 11 and « A game that stays light » |

**Cutting a file that has grown too big** (rule 16), as these were: move whole functions, unchanged, to a file named after the subject
(`panel-ship-trade.js` beside `panel-ship.js`); what two of the pieces need goes in a `…-kit.js`, so that the pieces never import each other in a
circle; the old file keeps the table or the assembly, and its header says where the rest went. Then look for the function's name in `docs/`,
in the comments of `web/js` and in `tools/`: each mention « `x` in `ui/y.js` » must follow.

## Buttons (owner's picks, button review 2026-12-07)

- A button that spends or earns money reads « Verbe · montant » (« Vendre · 6,14 M$ », « Payer la rançon · 2 M$ »). A button
  under a heading that already gives the verb (fuel, repairs, loans) keeps its short text and gets a hover text with the verb.
- An action with consequences (sell, lay up, reactivate) is a `.btn.small`, red with `.danger` for a sale; so is a quick
  amount that pays, borrows or repays on the click (owner's pick 2026-12-24). `.chip` only sets, picks or filters.
- One close sign, ✕, with a click area of at least 28 px (`.opp-close`, `.toast-close`, `.ba-del`, `.dialog-close`).
- One choice among several is a `.seg` bar (☰ menu, new game); several at once are toggle `.chip`s (victory conditions).
- Every key is written in « Comment jouer » → Commandes and in the hover text of the button it stands for.

## Where shared things live (use them, never copy them)

| Need | Use | File |
|---|---|---|
| Write a sum, a number, a percentage, a probability | `money`, `num`, `num1`, `numMax1`, `numMax2` (one or two decimals at most), `tonnes`, `pct` (value already 0–100), `pctOf` (share 0–1), `chance`, `dec` | `sim/format.js` (re-exported by `ui/dom.js`) |
| Book an income or an expense | `book(state, company, amount, category, ship)` | `sim/core.js` |
| Note a big moment of a company for the end-of-game newspaper (first ship, sinking, best voyage, office, buyout fought off) | `chron(state, company, k, data)`, `CHRON_KEPT` | `sim/core.js` |
| Store a setting, the player profile, a save | `KEYS` + `read` / `readJSON` / `write` / `writeJSON` / `writePacked` (large values written on a click: player save slots) / `readFlag` / `writeFlag` / `remove` | `ui/storage.js` |
| Load an old save | `migrate(state)`, `SAVE_VERSION`, numbered `STEPS`, `fillDefaults` | `sim/migrations.js` |
| Build the interface | `h()`, `dialog`, `confirmBox`, `toast` | `ui/dom.js` |
| Fold away a section that stays open across panel refreshes (one look for every fold) | `fold(key, summary, children)`, `setFold(key, open)` to open it before showing its panel | `ui/dom.js` |
| A 1–5 rating | `gradeEl` (one rising-bars icon) | `ui/grade.js` |
| Companies still playing, rivals of a company, office level of a company, a company's name from its id (in bold on screen) | `activeCompanies`, `rivalsOf`, `levelOf`, `companyName` | `sim/core.js` (`ui/panel-kit.js`) |
| Tell a player something (nothing for a computer company): now, in the notices of the hour, or later, when the code runs outside the day's cycle | `tellPlayer(state, company, kind, text, notes, extra)`; `queueNote(state, company, kind, text, extra)`; then what it shows, in `ui/notes-*.js` | `sim/core.js` |
| Cash minus bank debt and cargo loans | `netCash(state, company)` | `sim/core.js` |
| The month's number since year 0, the hour a year starts, a longitude brought next to another, a value kept between two others | `monthIndex(t)`, `yearStart(y)`, `nearLon(lon, ref)`, `clamp(v, a, b)` | `sim/util.js` |
| Days written in months. **Two ways, on purpose apart**: `monthsOf` by the calendar (what the advisors say), `monthsOf30` by slices of 30 days (victory pages, war room). They can differ by a month: ask the owner before making them one | `monthsOf`, `monthsOf30` | `sim/format.js` |
| The words of a key that only borrows (a credit contract to sign) | `signText`, on a `.btn.sign` | `ui/signature.js` |
| What a company's loan costs (rate today or at another debt; what borrowing more adds a year); is its debt heavy; is its cash box empty | `loanRate`, `borrowCost`; `heavyDebt`; `dry` (never `interestRate` alone: it leaves out the 3 points of a heavy debt) | `sim/core.js` |
| What a month costs a company; what it promised its shareholders in cash | `monthCosts`; `promisedCash` | `sim/loan.js` |
| How far a company is on its best road to victory (0 to 1) | `bestFrac(state, company)` | `sim/victory.js` |
| A pirate zone from its id; the odds and price of a watched big job; the veterans' crew level open | `zoneById`; `watchedOdds`, `watchPrice`; `briscardsUnlocked` | `sim/piracy.js`; `sim/bigjob.js`; `sim/crew.js` |
| A ship model's family (its first hold); a polluting good; a good's name inside a sentence | `familyOf`; `dirtyGood`, `goodName` | `data/ships.js`; `data/goods.js` |
| First letter in capital, one word or the other by number, an element by its selector; a text looked for as it is in a regular expression | `capital`, `plural(n, one, many)`, `$`; `reEscape` | `ui/dom.js`; `i18n.js` |
| Pieces of a panel page: figure tile, « name: value » line, a company's emblem | `stat`, `statSub`, `kv`, `badge` | `ui/panel-kit.js` |
| Pieces of a notice: the company's name before the text, its colour, its ship, a button that goes there, what a film needs | `say`, `textOf`, `companyColor`, `noteShip`, `goPort`, `onSee`, `sceneOpts` | `ui/notekit.js` |
| Drawing sums that touch nothing of the page (usable in a worker): 0–1 clamp, soft step, colours, dither, repeatable chance | `clamp01`, `smoothstep`, `rgb`, `toHex`, `BAYER`, `bay`, `hash`, `rnd` | `ui/pixmath.js` (re-exported by `ui/pixel.js` and `ui/tilekit.js`) |
| Is a port open for this ship today and still at a date (seasonal ice; an ice-class hull counts) | `iceOpenTill(state, port, t, ship)` | `sim/ice.js` |
| A ship's result since purchase and its yearly return on its price (« Rentabilité », trade cargo on board at cost) | `shipYield`, `shipStock` | `sim/core.js` |
| A company's trade goods bought and not sold yet, at cost (holds and warehouse) | `tradeStock`; the warehouse alone `depotStock` | `sim/core.js`; `data/depot.js` |
| A company's result for the running month or since the start (never `company.month` / `company.total` bare: unsold goods would read as a loss) | `bookNow(state, company, 'month' \| 'total')`, `bookTotal`; closed once a month by `closeStock` | `sim/core.js` |
| Office level rules (tiers, music steps) | `OFFICE_TIERS`, `officeTier`, `musicStep`, `reachedTier`, `shownTier` | `data/offices.js` |
| Ship proportions for every drawing; a model's other looks; the drawing of one ship (generation, options, look, paint) | `SHIP_ART`; `LOOKS`; `artOf(artKey(type, gen, opts, look, paint))` | `ui/shipshapes.js`; `ui/futureships.js` |
| A map ship's pace, smoke, zoom step and block size (the three views) | `paceOf`, `sootOf`, `smokePlan`, `shipZoom`, `chunkPx` | `ui/mapships.js` |
| A ship as a 3D model in its own livery, painted dot by dot for a heading and a view, and its wake | `shipMesh`, `paintJob` | `ui/shipmesh.js`, `ui/shiprender.js`, `ui/shipjobs.js` |
| A ship in a film (real model, fine drawing, hull cut at the waterline) | `vessel` + `sail` (its look from `sceneShipOf`) | `ui/bigfilm.js`, `ui/sceneship.js` |
| A fair-weather sea with one or several ships, as a still picture (the daily paper, the end-of-game paper) | `fairSea` | `ui/newspaper.js` |
| The words of a key that spends money (sum in the title type, line to sign) | `payText`, `kind: 'pay'`, `confirmBox(…, { pay: true })` | `ui/dom.js` |
| Smoke, fire, embers in a film | `smoke`, `puff`; `plume`, `blaze`, `embers` | `ui/pixel.js`; `ui/fireart.js` |
| A film in big picture (600 × 336): sky, clouds, swell, reflection, the ship, a person, rain | `bigFilm(paint)` and its kit (`grad`, `bank`, `shine`, `swell`, `calm`, `mirror`, `vessel` + `sail`, `human`, `downpour`, `frame`…); the player's captain: `captain`, `looseCap`; Augustin, the banker, sailors, pirates, camera moves: `augustin`, `pullBack`, `cut`…; a thing in a hand or on a table: `ui/bigitems.js`; a detail added to a character: `block` (reaches the next piece, no line of background at odd sizes); never pass a value that changes at each frame to a kept picture (`keep`, `grad`, `bank`, `dark`, `lite`) | `ui/bigfilm.js`; `ui/bigcaptain.js`; `ui/bigcast.js`; `ui/bigitems.js` |
| A row of settings (name, then its buttons), or the buttons alone | `choice(label, options, get, set)`, `YES_NO`; `segment(label, options, get, set)` | `ui/choice.js` |
| A yes / no option on a page, as a sliding switch under what it filters | `toggle(label, on, flip, title)` | `ui/choice.js` |
| Pick an emblem, a company colour, a captain (new game, look panel) | `emblemGrid`, `colorGrid`, `moodGrid` | `ui/identity.js` |
| Ready-made looks as pictures to click, or set several settings of look at once | `readyLooks(app)`, `pose(set)` | `ui/looks.js` |
| A talking portrait on screen (size, style picked by the player, repainted when the setting changes) | `fitFace`, `drawFace`, `portraitImage`, `shownStyle` in the key of a kept picture (`leaderPortrait`, `advisorPortrait`, `companyFigure` do it all) | `ui/portraits.js` |
| Pixel colours in an `ImageData` drawing (hex → integer, mix two, 4 × 4 dither), a ship's sprite above the waterline | `toInt`, `mixInt`, `bay`; `shipSprite(S)`; the dither table `BAYER` | `ui/pixelship.js`; `ui/showroompx.js`; `ui/pixel.js` |
| The office in a scene; for a picture taken only once, wait for its images | `officeShot`, `drawOfficeShot`; `officeReady(...shots)`; to play inside the room (lamps, someone at the desk): `officeLayers(shot)` | `ui/officescene.js` |
| A company's ship limit and bank ceiling (shareholders' pact), the cut past the limit, the share of fleet value the bank lends | `pactRoom(company)`, `cutShare(k)`, `progress`; `bankShare(company)` (read by `creditLimit`; never `0.6` by hand) | `sim/pact.js`; `sim/core.js` |
| What an advisor says (one page per character, the owner's rule for a line at the top) | `ADVISOR_LINES`, `SHARED`, `WORDS`; never a line typed in the rules | `data/advisorlines.js` |
| A sentence whose game words open the advisors' library; a sentence translated before it is cut into pieces (its element is `data-no-tr`) | `linkWords`, `shownText`; the words `KEYWORDS` in `data/advisorwords.js` | `ui/keywords.js` |
| The advisors' library: a subject's texts, and every number in them | `SUBJECTS`; `bookNumbers`, never a number typed in the text | `data/advisorbook.js`, `sim/advisorbook.js` |
| A computer rival's play style settings (debt, renewal age, tastes, attack…) | `styleOf(company)` (neutral for humans and companies with no style) | `data/aistyles.js` |
| Contracts and trades a ship could take now (sorted by profit per day), best port to sell its cargo | `jobOptions`, `bestOutlet` (AI and captain at the helm) | `sim/ai.js` |
| A ship waiting for the player's orders (counts, alerts, auto-resume, Tab) | `waitsForOrders`, not `isIdle` (which also counts ships on standing orders); `onOrders` | `sim/orders.js` |
| What a contract pays if delivered at a date (late penalty, spoilt goods, damage) | `paidAt(contract, t, damage)` → `{ pay, penalty, damage }` | `sim/economy.js` |
| Change a ship's road at sea: tie the way ahead to the part already sailed; fuel it takes and what must be delivered at sea | `joined(route, progress, points)`; `seaFuel(state, ship, nm, speed)` | `sim/waypoints.js` |
| A stop on the way for the Trident: what it costs, the rows of a game's window; when a ship reaches her client, stop included | `stopQuote`; `stopRows`; `dueAt(state, ctx, ship)`, never `etaOf` for a contract's deadline | `sim/trident/stop.js`; `ui/stoprow.js`; `ui/panel-ship-kit.js` |
| A ship type's name that opens what it can carry (broker, fleet, ship panel) | `typePick(state, tag, text, typeId, { gen, key })` | `ui/cargolist.js` |
| Risk shown before a decision (rule 1) | `riskLines`, `shadyLines`, `darkLines`, `piracyLine`, `patrolLine`, `iceLines`; one port call alone: `portRiskLines`, `spillLine`, `grudgeLine`; colour of a customs risk `levelClass` | `ui/risk.js`, `ui/shady.js`, `ui/dark.js`, `ui/piracy.js`, `ui/panel-ship-kit.js` |
| A hover drawn as a card instead of a text; the embargo fine at stake | `tipCard(el, build)` (on a `tile.js` reason or sign: its `card`); `embargoFine(state, ship, value)`, `contractMark(c)` | `ui/tooltip.js`; `ui/embargofine.js` |
| What a seizure would cost (bail, ransom, the fine on a dark cargo found), the parcel hold, the pirates' deal | `bailOf`, `darkFine`, `RANSOM`; `PARCEL_HOLD`; `dealPrice`, `PIRACY.release` / `dealDays` | `sim/dark.js`; `sim/shady.js`; `sim/piracy.js` |
| A ship's defects: condition from the logbook, effects (fuel, knots, handling, incident odds, virtue), defects that immobilise, what a yard fixes and its quote, the defects to reach N % | `syncCondition`, `defectName`, `defectBurn`, `lostKnots`, `defectSpeed`, `handlingK`, `defectOdds`, `holdingDefects`, `fixHow`, `yardNeeded`, `yardSpecialty`, `quoteJobs`, `idsToReach`, `defectsOf` (a seeded logbook for a listing or an estimate), `imageDefects` (the defects that cost virtue at each call in an image port, which three leader brains repair first) | `sim/defects.js` |
| A repair quote at a port (logbook jobs, warranty) and the logbook shown to the player | `eco.repairCost(state, ship, port, target, ids)`; `logbookEl`, `openLogbook`, `listingLogbook`, `listingLine` | `sim/economy.js`; `ui/logbook.js` |
| Fuel to buy for a voyage and its price here; the fastest speed that reaches a port (`paid`: with fuel the cash can pay); the slowest of the slider | `fuelToBuy(ship, need)`, `fuelBill(state, ship, need)`; `topSpeed(state, ctx, ship, to, speed, paid)`; `speedMin(type)` | `sim/actions.js` |
| The fuel pump (a window, from the fuel tile of the ship header) | `openPump` | `ui/pump.js` |
| Selling a ship to the broker (sum, confirmation, last-ship warning, why not); the window, the sale and its film with your own words | `sellButton(app, ship)`, `canSell(ship)`; `sellNow(app, ship, title, offer, opts)` | `ui/sellship.js` |
| A ship joins a company for good: her crew may be waiting (call it once she is complete, never for a loan) | `takeCrew(state, ship)`, after `createShip` | `sim/core.js` |
| A screen that took over a tab: where an old tab name leads (page, part to scroll to, fold to open) | `place(type, tab)`, one line per old name; `app.open` calls it | `ui/places.js` |
| Open a ship's Set sail tab on a city picked by another screen (sets the city, opens, plays the sail); never `form.dest` + `open` by hand | `app.sailTo(ship, port)` | `main.js` |
| Text folded under one line; `children` may be a function, built at the first opening (long lists, charts) | `fold(key, summary, children, { open, cls })`, `setFold` | `ui/dom.js` |
| Run a piece of the screen or of the loop that may fail without stopping the game; report an error already caught | `guard(where, run)`, `caught(error, where)` | `ui/safetynet.js` |
| A message that stays through a scene; what the Android Back button does to a window (`wrap.giveUp`, set by `dialog` and `promptBox`) | `toast(text, { keep: true })`; `giveUp` | `ui/dom.js` |
| Leave a game: remove its films, guests and waiting windows, so none follows on the title screen or in the next game | `dropScenes(app)` | `ui/popups.js` |
| The other human player still in the game (two players on one computer) | `otherPlayer()` | `main.js` |
| Several sentences on hover, one per line, each translated | `tips([…])` | `ui/dom.js` |
| Draw again and again (a film, a moving picture): the game's own beat, 60 pictures a second or the screen's, the player's choice; is it the map's turn | `nextFrame(run)`, never `requestAnimationFrame` for something that lasts; `mapDue` | `ui/pace.js` |
| Is a window open (question, film, receipt), asked at every picture | `windowOpen()`, never a `querySelector` in the loop | `ui/dom.js` |
| A picture painted once and reused (sky, glow, quay…) in a film; paint a film's first picture in small steps | `keep(key, make)`; `rehearse(paint)` | `ui/bigfilm.js` |
| The sea routes a ship will need soon, searched in the background | `lookAhead(ctx, state)`, `routesReady()` | `ui/routeahead.js` |

If a helper you need is missing, add it to the file in the table and import it. Don't write a local copy "just
for this file". If the helper is not in the table yet, add a row.

## Rules

1. ✓ **One way to write a value.** Sums, numbers and percentages go through `sim/format.js`, both in the simulation
   (notifications, news, ship log) and on screen. So:
   - no `(x / 1e6).toFixed(…) M$`;
   - no `Math.round(x / 1000) k$`;
   - no `toLocaleString('fr-FR')` and no `Intl.NumberFormat` anywhere else.

   `i18n.js` converts these formats to English (`12,45 M$` → `$12.45M`, `1,2 Md$` → `$1.2B`). That is why a
   template writes `${money(x)}` and never the unit. A template whose money part changes shape needs its `en.js`
   key updated too (for example `"Il faut {0}."`, not `"Il faut {0} M$."`).
   - The old local helpers (`fr`, `pc`, `pctTxt`, `k$`, `M$`, `fmtM`, `Mt`, `nf0`–`nf2`) are gone. A branch written
     before the clean-up that still calls one crashes on screen (v0.009: `oddsWords` called `fr()`, so a disputed
     payment's cash-in window never opened). The check fails on any call to them.
2. ✓ **Storage only through `ui/storage.js`.**
   - A new setting gets a key in `KEYS`.
   - Never rename an existing key: players would lose their settings or their games.
   - `write` returns `false` when storage is full or blocked. If losing the value matters, tell the player, as
     `autoSave` does in `main.js`.
   - The desktop build (Steam Cloud) will change only this module.
3. **Saves stay loadable.** A save from the released version must load in the next one. A lost game after an
   update is the worst bug a player can meet.
   - A new field stored in the state, a company or a ship gets two things: its value in `newGame` / `createShip`,
     and a line in `fillDefaults` (`sim/migrations.js`) for games already in progress.
   - A change that is not "fill what is missing" (a renamed field, a changed unit, moved data) becomes a numbered
     step in `STEPS`, and `SAVE_VERSION` goes up by one.
   - Before changing the format, make a test save with the released version:
     `git worktree add /tmp/pda-main origin/main`, then `node tools/save-fixture.mjs vN-bundleX 3 /tmp/pda-main`.
     Commit it in `tests/saves/`. `tests/saves.test.mjs` loads every one of them on each test run, plays two
     months, and checks that a second upgrade changes nothing.
   - Don't add new scattered `x.field ??= …` defaults for stored fields in sim files. About 100 `??=` exist in `sim/` (2026-11-30, not all on stored fields).
     Move them to `fillDefaults` when you touch that code.
4. ✓ **Names say what they do.** `book(state, …)` records money. `money(x)` writes a sum. Since the review,
   `money(state, …)` no longer exists in the simulation.
   - One name, one meaning. A local helper that fetches a record from the save is named for it (`orderState`,
     `councilState`, `heldOf`), never `book`. Don't write a second `seaOf` or `stepsOf` with another meaning: import
     the shared one, or pick a name of your own (the 2026-12-17 review renamed seven such pairs).
   - No second name for the same function (`export const a = b`): it hides who calls what, and one of them (`mafiaBonus`)
     made the game crash at load when files loaded in another order.
5. ✓ **The simulation stays pure.** `web/js/sim/` imports nothing from `ui/` and never touches `document`,
   `window` or storage. This keeps it testable in node, by the balance tools and by the save tests.
   - Random draws only use the `Rng` that is passed in (`Math.random` is used once, for a new game's seed).
   - A new draw reshuffles every later event for a seed. Mention it in the PR if balance results matter.
6. ✓ **No dead code.**
   - An exported function that nothing uses, an import a file doesn't use, or a local name (function or constant at the
     top of a file) that nothing reads, fails the check.
   - A deliberate exception goes in `KEEP_EXPORTS` (`tools/code-check.mjs`), with its reason.
   - A class of `css/style.css` that no code writes, whole or in pieces (`lv${n}`, `juke-${kind}`), fails too (32 were left in v0.113).
   - So does an import of a name its file no longer has: a function moved without its readers is a black screen at load.
   - When you remove a feature, remove its helpers, styles and `en.js` entries in the same PR.
7. **One definition per knob.** A tuning value lives in one constant in capitals, and the screen reads it from there.
   - ✓ `docs/mechanics/knobs.md` lists them all, file by file (`sim/` and `data/`). It is written by `node tools/knobs.mjs` from the comment above
     the knob, or at the end of its line: a new knob gets its comment, then the tool is run. The check fails when the page is late.
   - Never retype a number in a text: write `${pctOf(RISK.x)}`, not "12 %".
   - Rule 1 (no hidden risk) depends on it: the figure shown must be the figure simulated. A risk or a price shown
     before a decision calls the same function the simulation uses.
8. **Import direction.**
   - `data/` ← `sim/` ← `ui/` ← `main.js`.
   - `sim/core.js` should only import `sim/util.js`.
   - ✓ Today 16 modules of the simulation are caught in two import loops (`node tools/code-check.mjs --cycles`): one around
     `core` / `economy` / `ice` / `equipment` / `honours` / `clients`, one around the shadow trade (`dark`, `mafia`,
     `shady`, `plots`, `shadow`, `victory`, `takeover`, `actions`, `depot`, `hurricanes`). The check fails when a new
     module joins a loop or two loops join (`KNOWN_KNOTS`). When you touch those files, break one by moving the shared
     function down into a leaf module (`sim/regions.js` and `sim/perks.js` are built that way), and take the module off
     the list.
   - ✓ Every module of `sim/` and `data/` must load first and alone. Inside a loop, a module that reads an imported name
     while the files load (`export const a = imported`, a table built from an imported function) crashes with « Cannot
     access … before initialization » when another file happens to load first: a black screen. The check loads each one
     in its own process.
9. **Texts.**
   - French is the source, and the English entry goes in `en.js` in the same change.
   - Sentences are whole templates (`…${x}…`), never glued with `+`.
   - `node tools/i18n-check.mjs 0` checks the code texts in a few seconds. Without the `0`, it also plays a game.
10. **Art.**
    - New art uses the pixel styles: ships with `ui/pixelship.js` / `ui/shipmesh.js` (`vessel` of `ui/bigfilm.js` in
        event scenes), and the office with `tools/office-rooms/`
        (the rooms) and `ui/officepx.js` (what belongs to the player, laid on them).
    - Both ship styles (fine and chunky) must keep working.
    - The vector ship and office drawings are gone: every ship and office on screen is pixel art.
    - Ask the owner before starting a new family of drawings (CLAUDE.md).
11. **Panels are rebuilt; the refresh keeps what did not change** (`ui/panelkeep.js`, 2026-12-29).
    - `renderPanel` (`main.js`) composes the whole panel again: on every action of the player (`app.refresh`), and by itself about
      every 1.2 s while the game runs (`REFRESH`: less often on a slow machine), except when the player acted in the last 2.5 s
      or a dialog is open. A panel function therefore never patches the screen itself: it returns the page as it should be now.
    - On the refresh that comes by itself, the new page is compared with the one on screen. The same: nothing is touched. Different:
      the whole panel is replaced, as before.
    - A page made of blocks that each speak only of themselves (the fleet: one row per ship) may ask for its changed blocks only:
      `patch: true` in what the panel function returns, and `'data-patch': true` on each box whose children are such blocks. **Not
      when one block drives another** (a slider and the sum it changes, a search field and its list): one would be new and the other
      old, and the click would act on an element no longer on screen.
    - A page with a `canvas`, or one that takes an element back from the old page, is always replaced whole.
    - What follows for a panel function: a click handler reads the game when it is clicked (`shipOf(id)`, `app.state`), never a
      figure or a list captured when the page was made; and don't write in the page something that changes at every refresh without
      meaning anything (a random number, a counter): the page would never look the same. The numbered ids of the drawings
      (`url(#…)`) are already set aside.
    - Keep interface state (open section, chosen option, slider value) in a module variable or in `app.ui`,
      never only in the DOM.
    - A text field keeps its value and cursor only with `data-focus-key`.
    - Panel functions run often, so cache heavy drawings.
    - Nothing animates on a refresh (`motion.js`).
12. **Interface size.** Follow `docs/conventions.md` (Interface size): `calc(N * var(--vw))`, `localRect()` / `viewport()`,
    and `pixelRatio()` for canvases. The reference screen is 2560 × 1440; also check 1920 × 1080, 16:10 and 21:9.
13. **Desktop first.** The phone version is dropped. Existing phone code stays as it is, but don't add new
    phone-only or touch-only paths.
14. **Docs in the same PR.** This is the owner's rule (PR template). A new shared helper gets a row in the table
    above.
15. ✓ **Dark mode changes colours, nothing else.** `darken()` (`ui/darkmode.js`) rewrites `css/style.css` for the night; each
    rule must come out with every one of its properties, whole. A formula cut in two (`min(…, calc(… var(…)))`) shrank the
    panels in dark mode and sent their resize handle to the far left of the screen (v0.100). The check compares both sheets.

16. ✓ **Files and functions keep a size one can read** (`tools/code-shape.mjs`, 2026-12-29; the owner's ask: « see if everything is well
    labeled, organized and can easily be modified »).
    - A file: 600 lines at most. A function: 160. Those already above have a ceiling of their own, a little over today's size, in
      `BIG_FILES` and `BIG_FUNCS`. A ceiling goes down when the file is tidied; it goes up only with its reason in the PR. Tables of data
      (`data/`, `*data*.js`) have none.
    - Lines over 300 characters in the simulation, the panels and the notices: no more than today (`LONG_LINES`), so write a new one short,
      or shorten one nearby. Lower the number when you do.
    - Too big? « How the screen code is cut » above says how it was done for the notices and the ship sheet.
17. ✓ **One place per notice.** A `kind` is handled in one `ui/notes-*.js` file only; the same kind in two would silently drop the first.

## A game that stays light (speed review, 2026-12-29)

Owner's goal: « avoid having a lagging game on smaller machines ». His pick for the pace: « just make 60 fps, and give the option to go
higher if the player wants […] we could even go 15 when something else runs ». What the review found and what holds now:

| Part | Before (v0.112) | Rule now |
|---|---|---|
| Pictures per second | as many as the screen asks (144, 240), map redrawn each time, time stopped or not | 60, or the screen's (☰ → Affichage). Map, top bar and compass: 30 while time is stopped, 15 behind a film or a window (`PACE`, `mapPace`); at once at full pace when the player moves the map |
| Start-up | 40 days of the demo game played before the title | nothing is computed before the first picture: the demo plays in 5 ms slices once the title is up (`DEMO`, `warmDemo`) |
| Sea routes | one full search per port, 35 to 100 ms each, in the middle of the game; 1 MB per port kept for ever (220 MB after a year) | searched ahead in a worker (`routeahead.js`), stopped when the port is reached if the page needs one at once, kept as short lists (3 KB per port) |
| Open page | replaced whole every 1.2 s | rule 11 |
| Texts in English | a sentence already in English went through the dictionary again (up to 280 ms for a long one) | `tr` remembers its long results (`SENTENCE`); a hover text made of lines goes through `tips` |
| Films | every sky and quay ever painted was kept (222 MB after the 76 films); the first picture could freeze the game 0.2 s | what has not been used for 30 s goes, past 48 MB (`KEPT`); the first picture is painted in small steps (`rehearse`) |

So, when you add something:
- **In the loop** (`loop` in `main.js`, anything called at every picture): no search through the page (`querySelector`), no size read
  (`getBoundingClientRect`) unless something moved, no text rewritten when it has not changed. What only needs to be right « soon » is
  checked once or twice a second. Leave at once when there is nothing to show.
- **More than about 10 ms of computing** while time runs is felt as a jerk on a small machine (four times slower than a good PC): cut it in
  slices, or give it to a worker (`routes-worker.js` is the smallest example), with the page able to do it alone if the worker fails.
- **Anything kept for later** (`Map`, array of canvases) says when it goes: a size, a number of entries, or the end of what it serves.
- **Hidden means not drawn**: nothing is painted under a full screen, in a closed panel or behind the title.
- **Two kinds of canvas** (found on 2026-12-30 while looking for the zoom freezes below). Firefox paints a canvas on the graphics card, except a small one (under
  128 × 128 = 16,384 pixels in all) and one asked with `willReadFrequently`: those stay in the processor. Copying (`drawImage`,
  `createPattern`) or reading (`getImageData`) a canvas from the card into the processor stops the page until the card has finished
  **everything** it was given, and a zoom gives it a lot. The other way, or between two of the same kind, costs nothing. So a canvas that is
  copied into a small one, or into one that is read back, is asked with `willReadFrequently` too, with the patterns laid on it; or the small one
  is made large enough (`SPACE.least`, the storms, whose clouds can only come from the card). Chromium has the same two kinds with its own
  limits. `node tools/speed.mjs` zooms at 2560 × 1440 and lists every such copy with its line: there must be none.

Measured on that day, v0.112 then this version, four runs each, the middle one (12 s at speed 3, a game in its tenth year, fleet page open, hidden
browser without a graphics card): first picture 3.7 → 2.4 s; pictures per second 23 → 30; time lost in freezes over 50 ms 4.7 → 1.9 s,
the longest 0.51 → 0.34 s; map pictures per second while time is stopped 43 → 30; route tables in memory 80 → 39 MB after half a minute.

To measure, always compare two versions on the same machine: `node tools/speed.mjs` (its header lists the measures), then the same with
`--root` on a copy of the released version (`git worktree add /tmp/pda-main origin/main`). It runs a hidden browser without a graphics
card, where the map costs far more than on a real PC: its figures only serve to compare, never quote them as a player's.

**The zoom freezes reported by the owner** (2026-12-30, Firefox, 2560 × 1440: « every time i zoom in zoom out, i got 1 sec freezes »). Cause: the
real-time night, which his own look turns on (`owner` in `ui/looks.js`). Each time the zoom came to rest, the page repainted the glow of the city
lights over one and a half screens each way, two blurs over 8 million pixels, in one go. Reproduced with his look on v0.112, v0.113 and v0.114: one
stop of 1.0 to 1.2 s per zoom, in and out; 0.2 to 0.3 s now that a worker paints it (`ui/citylights.js`), about what the same zoom takes with
the night off. The lights are the same in Firefox, pixel for pixel. Not seen on his computer.
- **Reproduce with the player's look, not the default one.** The first answer named the small Moral compass, from a count of canvas copies
  made with the default look, in a game where the compass was not even shown. `node tools/speed.mjs` now zooms with the night on and gives the longest stop.
- `filter: blur()` on a canvas is computed by the page, in Firefox as in Chromium without a graphics card. Above a few hundred pixels a side: a worker.

Found on the way and removed too, waits of another kind (« Two kinds of canvas »): the small Moral compass, the sea ice read by the living sea, the
swell of the pirates' water and the net of light of the reefs (pixel maps, small reefs), the sheet of a small storm. Over twelve zooms of a game with the compass
shown: 129 such waits on v0.113, none now; Firefox with its canvases on a simulated card, a middle picture while zooming: 157 ms, 42 now.

Not checked by the review: a real small laptop, the graphics card's share, Firefox (on Windows, still not), a 144 Hz screen.

## Before opening a PR

- `node tools/code-check.mjs` (about ten seconds).
- Added, renamed or removed a setting in `sim/` or `data/`: `node tools/knobs.mjs`.
- A branch that started before a clean-up: merge main first and re-run the check. A helper the other side
  removed only fails on screen, when that line runs.
- Added or changed a text: `node tools/i18n-check.mjs 0` (a few seconds).
- Changed what an advisor says: `node tools/advisor-lines.mjs` (18 words at most, in both languages).
- Changed what a save holds: a test save from the released version, then `node tests/saves.test.mjs`.
- The full `npm test` runs once, at release, in the bundle (owner's process).

## Known debt (not fixed yet)

- Still above the sizes of rule 16: 21 files and 17 functions (`tools/code-shape.mjs` lists them). The longest are drawings read from top to bottom
  (`buildShip`, `buildModel`: leave them) and lists of cases worth cutting the day someone works there (`computeAlerts` in `ui/alerts.js`,
  `routeOf` in `sim/advisors.js`, `sailHour` in `sim/game.js`, `departTab` in `ui/panel-ship-sail.js`).
- 182 lines over 300 characters in the simulation and the panels.
- 16 simulation modules in two import loops (rule 8; list: `node tools/code-check.mjs --cycles`).
- About 280 `??=` in `sim/` (rule 3; 80 at v0.009, 100 at v0.020), not all on stored fields.
- About 60 random ranges in `sim/` written in place (`rng.int(10, 20)`) instead of a named knob. When one is shown to the
  player, move it to a knob and write the screen text from it (rule 7), as `PARCEL_HOLD` and `PIRACY.release` were.
- `en.js` still holds entries no code uses any more. Composed texts make automatic pruning unreliable, so remove
  entries by hand when you remove their text.
