# Conventions: interface, art, text and English

The owner's conventions for the screens, the art, the texts and the English version, moved from `CLAUDE.md`
(2026-12-17). Code rules (formats, storage, saves, dead code, imports) are in [code-health.md](code-health.md).
Read the bullet for what you are changing before you start; a change to one of them is the owner's call.

- **Code health (read `docs/code-health.md` before adding a helper, a setting or a saved field):** sums and
  percentages through `sim/format.js` (`money`, `num`, `pctOf`…), money booked with `book(state, …)`, storage only
  through `ui/storage.js`, a new saved field gets a default in `fillDefaults` (`sim/migrations.js`) and released
  saves in `tests/saves/` must keep loading, no dead exports or imports. `node tools/code-check.mjs` (npm test, CI)
  enforces the mechanical rules.
- In-game text is French; code comments in French.
- An advisor's line (owner's rule 2026-12-24): the next right move first, then why, about 15 words, 18 at most in both languages;
  flavour after it, five words at most, never a story about their life ([15](mechanics/15-victories-honours.md), « What they say »;
  `node tools/advisor-lines.mjs`). Big moments (how you win, a cheer, what he thinks of a library subject) get 25 words, and the advisors speak as the stars and coaches
  they are (owner, 2026-12-28). Never a gender for the captain in French. The masculine hides in
  participles and adjectives after « vous »: turn the sentence round (« on vous prévient », not « vous serez prévenu »; « rien que pour vous », not « pour vous seul »).
- One name for each thing (owner's picks 2026-12-27, on the list of inconsistencies). Keep to these in new texts:
  - English: Machinery, Grain (not cereals), Timber (not wood), Coffee and cocoa, General cargo, Refrigerated holds, Approach shippers
    (not prospect), Northern Sea Route, Yard survey (the five-yearly visit; « inspection » is what the authorities do), denounce a
    shipper (« report » is to customs), takeover (« i prefer Takeover », never buyout), an advisor's step (not stage), basic / advanced / elite training (the crew levels, owner 2026-12-29) and Old hands, Shipyard tab, credit limit, « 67% » without a space.
  - French: carburant (not fuel), Inspection au chantier (the five-yearly visit), chargeur (not client), « 1er déc. ».
  - Both: Records (their trophies stand in the office), Alertes / Alerts. Scores and victory percentages are always rounded down
    (`Math.floor`, `roadPct`), so that two screens never show two numbers. The office level leaves the honours out (`assetWorth`),
    the ranking counts them (`netWorth`): a line that sets one beside the other says « hors distinctions ».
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
  status labels, French around names in `data-no-tr`, sums in the French format). `--save v9-bundle57` starts from a released
  save, for the late-game screens. A trading house or a rival leader's company whose name holds a French word gets its
  English one from `RENAMED` in `i18n.js`; new companies are named in the player's language (`ui/screens.js`). Proper names and never-shown texts go in `tools/i18n-ignore.json`. The Trident's films are painted on a canvas with their words
  in both languages inside the film's own file (`files` in the same list: the check skips them, so read both when changing one). In French, the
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
  like an online map (owner's pick 2026-11-30): anything drawn at a point of the world goes through `eachCopy` in `map.js`. A line
  through several points keeps each one next to the last (`polyline` in `map.js`): `toScreen` alone puts a point past the edge on the
  other side of the map, and the line then crosses the whole screen.
  The side panel can't be dragged wider than on a 16:9 screen of the same height. Write `calc(N * var(--vw))` / `var(--vh)` instead of `vw` / `vh`, convert screen coordinates with `localRect()` /
  `viewport()` before positioning an element, and size a canvas with `pixelRatio()`; the map stays `.unzoom` and scales its own drawings.
- The four victory pages share one layout, coloured by the victory: header with the medal's moving material, strip of the War room's console, race
  (owner's pick 2026-12-27, `victoryHead`; the companies in pictures since 2027-01-01, each in one frame of its own colour so that one sees who goes with which picture; [15](mechanics/15-victories-honours.md) « The victory pages »); never a picture that gives the ending away.
- The advisor's page (owner's pick 2026-12-28, « B: the sea chart ») takes the top of the victory pages, then a painted chart that stays the
  same by day and by night (`sea-…` in `OBJECTS`, `ui/darkmode.js`): `ui/seachart.js`, [15](mechanics/15-victories-honours.md) « The advisor's page ».
- The sunset of the opening film stays behind the title, new game, load and end screens (owner's pick 2026-12-24, `ui/sunsetback.js`).
- Living pictures (owner's pick 2026-12-22: opening film, ship at sea, harbour; `ui/sunsetfilm.js`, `ui/living.js`; dry dock of the Chantier tab, owner's pick 2026-12-23, `ui/livingdock.js`; the small painted scenes of
  the ship's options use the same painter, `tools/yard-pictures/`). Rules: a
  ship in a picture is cut at its waterline and its reflection starts there (« the boat is litterally floating above the
  water »); against the light, everything is a dark shape and the colours are few; a picture never invents a risk: rain and
  lightning only in a real storm, ice and northern lights only when the ice is really there, welding sparks and workers in the dock mean the yard is at work on the ship, no
  fog banks (fog = collision film); a company's colour stays readable at sunset; both ship styles work; a ship keeps the same
  size and the same pixels from one picture of its sheet to the next (« not the same size and resolutions … making the boat look
  weird when on the docks », owner 2026-12-22: `sheetShip` in `ui/livingsea.js`); the fixed picture
  comes back with ☰ → Animations off or without a graphics card.
- Ship art (owner's pick): hand-pixel look, drawn procedurally from `SHIP_ART` (`ui/shipshapes.js`, proportions in metres, beam `B`). Detail
  views (inspect, ship sheet, broker cards, thumbnails) use `ui/pixelship.js` (a `<span class="px-ship">` that gets a
  canvas, slot `big` animated at 8 fps; in the new-ship order window the ship floats in its yard's showroom, one country style
  per yard, owner's pick 2026-12-10: `room` option, `ui/showroompx.js`; a ship on order is built in the same hall, basin
  drained, opened from My fleet or its 🚧 yard tag on the map, owner's ask 2026-12-11: `buildWindow`, `room: 'showroom:<yard>@<share>'`); the map (routes dashed in the company
  colour) shows, at the player's choice (owner's pick 2026-12-04, ☰ → Affichage → Navires sur la carte; from above by default since owner's pick 2026-12-07, a player's own pick is kept), ships turned to their heading (16), three-quarter or from above, or ships from the side, facing east or west, all rendered from small 3D models of the same `SHIP_ART` (`ui/shipmesh.js`, `ui/shiprender.js`, `ui/mapheading.js`; owner's picks 2026-12-23, and 2026-12-24 for the side view): the ship keeps its own livery, the company shows only on the funnel and in the neon light under the hull, a livery colour seen from above stays away from the seven company colours (`TONES`), empty = rides high on its red belly with no boxes; the wake shows the pace relative to the ship (`paceOf`: eco = a short pale stub, no white foam, no smoke; service = white wake; full = long wake, bow wave, grey smoke), and black smoke at every zoom means an old (over 20 years) or worn ship, thicker when damaged (`sootOf`, owner's pick 2026-12-04). Two styles,
  fine (default) and chunky, switched in the ☰ menu (`pda-ship-style`); both must keep working. The Désarmé tab of a laid-up ship (and the Chantier tab when the dry dock can't be shown: animations off, no graphics card) shows the ship from the bow at about 20° (owner's pick 2026-12-13, `ui/shipbow.js`, `view: 'bow'`; finer pixels than the side view, one screen pixel each, owner's pick 2026-12-14); drawn off the page, with a slow harbour mist from the side view while it draws, `ui/shipmist.js`, owner's pick 2026-12-21):
  docked at a terminal quay whose berth and yard follow the type while in port (the port fills the right side, no isolated pier), open water at sea; the hull continues under the waterline and the painted sea runs to
  the camera's own horizon, so nothing floats (owner's ask). Event scenes
  are films in big picture (owner's picks 2026-12-22 and 23, `ui/bigfilm.js`, `ui/bigcast.js`): 600 × 336, the ship in its fine drawing
  whatever the ship style, the hull cut at the waterline and reflected. Rules from his reviews: a film starts on HIS ship or on the
  captain, then goes inside; one plain visual gag or one slow zoom out, and a joke that needs explaining is redrawn; no chart in the
  corner, little text; the player is the captain they picked, old or red-haired (see the portraits below), and nobody else looks like either; other
  owners' ships never wear the company's colour; every face has eyes, no blacked-out face; a spyglass seen from the side never shows its
  end glass; no confetti except for the big honours; no fog bank, rain only in a real storm; the Mafia is scary; sober for weapons, drugs and
  passengers; the last picture stays alive (something breathes, blinks or flies) for as long as the window is open.
  New ships look newer by generation (owner's pick, `ui/futureships.js`): pass the drawing key `artKey(type, gen, opts, look, paint)`
  wherever a ship is drawn; 2028 X-bow on the model's own hull colour (owner's pick 2026-12-23), 2031 wing sails, electric ships on hydrofoils (small ones hover).
  Every model has several looks (`LOOKS` in `ui/shipshapes.js`, `ship.look`, owner's picks 2026-12-23 and 24: four for the coaster, old cargo ship and
  multi-purpose ship, today's + older + newer for the others): a new
  look keeps the model's size, colours and cranes ([07](mechanics/07-ships-crew-equipment.md) « Looks »).
  A player's new ship can wear its yard's colours (`YARD_PAINTS` in `data/paints.js`, owner's pick 2026-12-24): a new set stays 16 CIEDE2000 away from the
  company colours in its `map` tones, stops before the ship's name, works in both ship styles and goes at the end of its yard's list (ids are saved).
  The office is ten pre-painted rooms (`tools/office-rooms/`, Blender then dither and ink; owner's pick 2026-12-24, « Repainted in depth »): one fixed moment
  per level (1 rain, 2 morning, 3 sunset, 4 clear day, 5 above the clouds), night when blacklisted (little red in those rooms, and other furniture at levels 2 and 3, owner's pick 2026-12-24), the light never follows the game's hour; the
  level-up, record, misdeed, buyout, evening-news and ruined-ending films show the same rooms (`ui/officescene.js`). Map sizes (owner's pick): ships ×1.5 and port names 13 px
  at 1920 × 1080, times `uiScale()` (`MAP_SHIPS`, `CITY_PX` in `mapships.js`); ships grow with the zoom by whole steps
  (owner's pick: ×1, ×2, ×3 by the rounded square root of the zoom, `shipZoom`; finer detail at each step, in the three views); port names are drawn over the ships,
  under the selected ship and the tags' badges; chunky blocks stop at 3 screen pixels before that zoom step. Docked ships
  are not drawn on the water (owner's pick 2026-12-05: zoomed out, the free water was often far from the port): ships
  in port make tags at the end of the port's name, one per company at every zoom (yours first: pill in your colour, 🚢,
  count, badge of the most urgent activity; a rival's is smaller, no badge, so its ships never vanish when they dock);
  one ship → click opens it, several → the port page on its ship list; such a port is always named (`drawTag` in
  `ui/map.js`, mechanics doc 01).
- **Clear tiles and short summaries** (owner, 2026-12-22: « Can we implement more of those at scale? like having the contracts
  with the reason why you cannot take it in one line is huge in terms of ui »; « your approach on how to summerize what happened
  on the first month. Just focusing on the important parts. really good. we need more of that in the game »). A tile, with
  `ui/tile.js`: what it is, the sum in large, two or three reasons in plain words, each on a small flag (green = for you, red = against, owner's pick 2026-12-27
  instead of ✔ and –; the same flags on ships and equipment; a risk keeps its icon and is never dropped), one button; exact figures on hover. When a reason says the offer gives trust or virtue, the word carries its
  icon, 🤝 or 💚 (owner, 2026-12-22: « when they give something and it's writen in text, add the icon »), contracts and
  opportunities alike; oil, which lowers virtue, carries the green broken heart 💔. An offer that is closed says in one line what is missing and how much, and
  if playing opens it, a gauge and how. A summary says the result, the two or three things that weighed most, the next step, and
  nothing else ([mechanics 18](mechanics/18-first-game.md)). Done: contracts, opportunities, used and new ships, trade, equipment (his
  pick « Build all five »); summaries: month, quarter, year, loading a save, a ship's year, the office results (« Add all five »,
  lines from `ui/recap.js`). Ask the owner on samples before changing another family of cards.
- **Signs instead of sentences** (owner, 2026-12-29, after a test of crowded screens and his line-by-line picks; opportunity cards, contracts):
  an icon with an arrow or a very short value, the whole sentence on hover (`sign` / `signBad` in `ui/tile.js`). Only the ones he reads at once stand
  without a word: 🤝 ▲, 💚 ▲, 💔 ▼, 🚢 with the ship's name and her days, ⏳ 6 j; any other icon keeps two or three words (« 🚧 livré en 118 j »). **A warning
  is always written** (owner, same day, after seeing the cards all in icons: « the warnings need to be written »), rule 1. Zero is information (« Zero is not null »): « À bord : vide » stays. On
  a contract or trade card the sum received comes first, in navy, then the margin, then the profit per day in grey (his order, 2026-12-30). **Cleaning
  a screen never adds to it**: a sentence taken out goes to the hover, not into a new tile or a unit beside each row (« Why did the agent in charge
  of removing text added text on Shareholders? », same day), and nothing changes place without his asking. A value read against a goal says « Actuellement : X », never « vous : X ». The
  advisor's words, second-hand dealer Augustin's included, stay readable without a hover.
- **A change of words on a crowded screen says how many words it had before and after**, one short line in the release notes (owner's pick 2026-12-29:
  no word limit, no « one in, one out » rule). Count the page's text on the same save before and after.
- Guided first game (`web/js/ui/guide.js`): its cards ring real buttons through stable markers
  (`data-guide="buy|accept|dest|sail|collect"`, panel tabs' `data-tab`, rail `data-panel`).
  Keep these attributes when reworking those buttons, or the tour silently loses its targets.
- ☰ menu (owner's pick, `ui/gamemenu.js`): tabs at the top like the panels, ⚓ Partie, 👁 Affichage, 🎬 Scènes, 🔊 Son, 📖 Aide, language
  button in the corner; settings switch in place (the menu stays open). A new setting goes in the tab that fits, not a new button. What only
  changes how the game looks goes in the look panel (`ui/looks.js`, owner's pick 2026-12-24), as a picture taken in the game
  (`tools/looks/pictures.mjs`), never as a row of words in the menu;
  a film players may not want to see gets its chip in ☰ → Scènes (`FILMS`, owner's picks 2026-11-30 and 2026-12-31), greyed with « Aucun film ».
- **Films do not interrupt** (owner's ask 2026-12-25): a film that asks nothing plays small above the ranking while the game goes on. The center,
  with time stopped, is for big events and for what is part of a decision (`big` in `SCENES`; list and his words in
  `docs/mechanics/01-architecture.md`, « Small films »).
- **Fewer pages** (owner's pick 2026-12-22, « Do all 17 lines », from https://claude.ai/artifact/6x12BJ665kLgr8Ddh2tVcH: 48 pages
  became 34, the earnings view of the fleet being a second tab). Before adding a tab, look for the page it belongs to: a thing has one home, a thing needed only sometimes is
  one line that opens (`fold`) or waits for its moment. A page that takes over a tab gives the old name a line in
  `ui/places.js`, so every link keeps leading somewhere.
- Office keeps 4 tabs (Argent: cash, loans, insurance folded, accounts; Actionnaires: the shareholders' pact and its June
  meeting, 2026-12-19; Réputation: the two scores, who trusts you, then folded the explanation, the quarterly report and your
  flag; QG stratégique: the War room in its own room, a tactical-screen table seen at an
  angle, entered through airlock doors from another Office tab; buyouts and claims live on the 🚩 medal's page, owner's asks
  2026-12-21; the two link to each other). Selected buttons fill with their colour, never only an outline (owner's ask
  2026-12-21), navy with white text in the War room too since 2026-12-24 (amber before); its push buttons light in the colour of
  the victory they aim at instead, reputation white). Each victory has a
  medal button on the control panel (🚩 🌟 🏆 🗡, own colour, texture and outline: domination red flag cloth with black iron, reputation white marble with gold, legend blue waves with greyed verdigris (owner's pick 2026-12-21, replacing the lemon yellow: every ring is a metal), shadow purple shadows with silver, owner's picks 2026-12-07, tiles in `web/css/vic/`; the ★ score stays gold; eight progress lamps around it) (`.vic-rail`, `data-victory`) opening panel `victory`, one page
  each: the race, then domination → the companies (ranking, one line to buy or break each rival); reputation → deeds; legend →
  records; shadow → the shadow road and misdeeds.
  The reputation star ★ is always gold (`--star` / `.star` in `style.css`), the big one of the top ribbon included: a faceted star in the metal of the victory medals (`ui/repstar.js`).
- Buttons (owner's pick 2026-12-24, « Buttons » in `style.css`): raised = press me, flat and filled = chosen, flat and pale = not possible. A
  `.btn` is a key with a rim and a lit top edge, like those of the control panel: cream, `.primary` navy, `.danger` red words; bright gold on the Mafia's dark ground, the show's own brass and navy on the ship show's, never one for
  the other; a wooden plank with its hatch (`.btn.stow`, 2026-12-24) only for « Cacher à bord » in the discreet offers. The small ✕ ✎ ❮ ❯ ← (`.icon-btn`, `.dialog-close`) are the same keys. The relief is drawn inside the button's box, so no frame
  cuts it. Another colour or size goes through the variables `--key`, `--key-rim`, `--key-lit`, `--key-over`, `--key-flat`, `--by`,
  `--bx`, never through `background`, `border-color` or `padding`; night values in `dark.css`. Tabs, filters and settings (`.chip`) and
  switches (`.seg`) stay flat, navy when chosen, the goods of Markets and Ports included (no yellow for a choice). A setting with two states shows both,
  the running one in navy (owner's pick 2026-12-29, language and music): never one button that names now what runs, now what a click would start. A yes / no option on a page is a sliding switch,
  its name on the left, under the picture or above the list it filters (`toggle`, owner 2027-01-01: « should look like a ui toggle button situated under the image », the Trade tab's embargo option too), never on a picture. What pays, borrows or sells is
  never a `.chip`: fuel, borrow, repay, survey, depot stock. Not concerned: the War room, the control panel, the top ribbon, the newspaper.
- **Spending money** (owner, 2026-12-27: « something that feels like you spend your money well », « I dont think we need another color for when you
  borrow. you still buy »; look picked 2026-12-29, replacing the pale blue contract of v0.110: « the new buying button doesnt really look good »):
  a key that buys, orders, repairs or pays is `.btn.pay`: the navy key of `.primary`, a small brass ship's bell, the sum in brass in the title type.
  The bell sways under the mouse and rings only once the money has really gone (`ui/paybell.js`), in time with the purchase sound: a cash drawer that
  opens with a ding (`play('pay')`, `sons/caisse-achat.mp3`, his file, 2026-12-29: « let's use this sound for buying things instead », after one release
  with a ship's bell sound). `app.act` plays it by itself for any `.btn.pay` key; give `sound` only for another noise (fuel keeps its pump),
  `bell: false` when nothing is paid yet (a bid at auction: the bell rings at the hammer). The other cash register (`cash`, `sons/caisse.mp3`) is for money coming in. In a window
  give the button `kind: 'pay'` or `confirmBox(…, { pay: true })`; elsewhere write the words with `payText(…)` (`ui/dom.js`). Same key when the bank
  lends the money (« Emprunter X et acheter » buys). A key that sells shows the money received, loan repaid, and the profit beside it (owner, 2026-12-27: « the button should focus on
  the value getting in »). Not for: selling, the bank's own page, the Mafia's windows (gold keys), the war room's steel keys.
- **Borrowing** (owner, 2026-12-29: « I would probably like the signing buttons to borrow, the ones we dismissed to buy. can you make them look like you
  are signing a credit contract? »): a key that only borrows is `.btn.sign`, a credit contract on pale blue paper with fine waves, like a cheque (owner, 2026-12-30: « can you make the background
  of the button pale blue? (like a cheque) »; cream for one day before), a line to sign and a fountain pen
  (`signText(…)` in `ui/signature.js`). Once the money is lent the pen signs a copy of it in time with his sound (`sign`, `sons/signature.mp3`); `app.act` does it by itself.
  Night colours in `dark.css`: the paper stays pale blue. Repaying is a plain `.primary`, silent.
- **Closing** (owner, 2026-12-27: « the red cross close this way is the obvious one »): a cream key with a red ✕, all red under the mouse. With a
  word, `kind: 'shut'` / `.btn.shut`; alone in a corner, `.dialog-close` or `.icon-btn.shut`. Only for closing, never for refusing.
- **Navy = what you chose** (owner, 2026-12-27: « We stick with Navy for the game. I'm fine with Teal for the display menu »): any chosen
  option, card or tick reads `--pick`; the look panel and ☰ → Affichage alone turn it teal. Teal elsewhere = titles, links and arrows.
- **One look per thing** (owner's picks 2026-12-27, page of 23 letters): trust 🤝 bars blue (`--trust`), virtue green; people who talk do it in one
  bubble (`.bk-line, .adv-quote, .tri-say p`), without quotation marks; names of ships, yards and companies in bold title type; links end with
  →; the promises' three tiers are the sea getting rougher (`pb-sea`: calm, swell, storm); a gang's windows are dark, the law's are light.
- **Speed strip** (owner's pick 2026-12-27, `ui/speedstrip.js`): your own ship on a strip of sea, in the height of one line; the slow part is
  a little greener (« just a small color difference », then 2026-12-29 « a tad greener on the color so we can see the separation »), and a few virtue
  hearts bubble up there (« less virtue hearts »: about five at a time, `APART`), more of them where there is more to earn.
- Section titles (owner's pick 2026-12-24): one kind, the Fleet page's: Stardos Stencil, 15 px, capitals, teal. One rule in `style.css` (`h3,
  .order-head, .goods-fam, .ps-label, …`): a new title class joins it and only sets its margins. On Markets the goods' shelf keeps its colour band.
- **The two bars** (top ribbon and control panel, owner's picks 2027-01-02: « one version where all the ribbons would have the metal look, with white
  buttons »): cut from the same material (`ui/bars.js`), brushed steel unless the player picks another in the look panel (« let some people
  choose their material color and type »: navy grey, harbour green, white liner, rusty plate, teak deck, varnished mahogany). They meet in a rounded corner.
  On both, white and raised = you press it, pressed in and navy = it is open. On a dark material (`deep`) what is printed on the bar turns pale; the keys,
  tiles and news boxes never change with the material. **Nothing in a material may cross the words** (2027-01-02: the white liner's red line was
  « colliding with everything », the teak's joints were « unbalancing the top ribbon »): no line, no joint; the teak is one wide board, the rust eats in
  from the edges and runs down. The status colours printed on the bar are darker than on paper (`.hud` in `style.css`): readable on steel and teak.
  What holds the material fits it (`fix` in `BARS`): domed rivets on the metals, teak plugs on the deck, flat slotted brass screws on the mahogany (2027-01-02,
  after his question « poincons should still appear on wood? »: a rivet holds steel plates, wood is plugged or screwed).
- Control panel (right of the map, `ui/rail.js`, `ui/railkeys.js`, `ui/railart.js`, owner's picks 2026-12-23 and 2027-01-02): part of the ship's machinery, never an
  object standing on the map (a lighthouse, a crane remote: « it's a world map level, it doesn't work if we itemize »), and no brass on the default steel
  (« the brass is loading the interface »). Seven white keys like the speed buttons, the name under the key, never on it (readability). **The picture is
  drawn in ink with one very small part in colour**, the colour of the key's light (« only one part on the button is with a bit of color from the light of
  the button, the rest is drawn in black »): Alertes two red waves while an alert waits, nothing red on a calm bell (« the bell shouldn't have the clapper red: it looks
  weird », and never the whole key: « red is contrast enough to work »); Flotte the sea in blue (« the SEA should be blue, not the chimney »); Courtier the price tag of the ship in a bottle (2026-12-30); Bureau the flag, sign or door of the company's
  own building, in its colour, one building per office level (`ui/railoffice.js`, owner's pick 2026-12-30: « representing the building is a good idea »);
  Marchés a small green arrow; Ports the setting sun in purple (« the sun should have been kept purple »); Conseil a small blue speech bubble beside the advisor's face. An open page's key lights in that colour
  (`HALO`), its coloured part lighter so it stands out from its own glow. All are painted in fine pixels, one per screen pixel, lit from the top left like the victory
  medals (`ui/keyart.js`, painter `ui/relief.js`; 2027-01-02: « these adjustments feel rushed »). Medals and music switch keep their own look (« except the victory buttons music switch »): a pressed medal is lit from inside, eight
  big lamps each rather than many small ones. The speed buttons stay in the top bar (an engine telegraph was tried: « too messy »).
- Top ribbon (`ui/ribbon.js`, `ui/drum.js`, `ui/flap.js`, owner's picks 2026-12-23, 24, 27, 29 and 2027-01-02): about time, in the control panel's material.
  Everything that moves or changes is on white paper in a frame; names that never change are printed on
  the bar. Two kinds, never a third. **Figures flip**: the money and the date are on flat white tiles, one per sign, in stencil, cut by a hinge like
  a departure board, as close to each other as a thin line, and heard as they land (owner, 2026-12-29: « what i actually wanted were
  white tiles that flip with the sound », « closer to each other like the drums »; never black, he was « still not convinced »). At office levels 1 to 3
  the money and the date are on worn cards: grey edges, specks, a folded corner here and there, less at each level, clean from level 4
  (owner, 2026-12-29: « could you make the money and date tiles a bit worn from level 1 to 3? »; no longer yellowed since 2027-01-01, « make the tile the same
  white as the other white buttons on the top »; the figures stay sharp); the Moral compass's tile stays clean (`ui/wear.js`). **Words
  roll**: one drum of one or two lines behind its glass for a news item, the promise, the selected ship (owner, 2026-12-27: « B's is
  perfect »; 2026-12-29: « the news can stay as drums »). The
  paper is always white; one solid tab on its left, the icon in white on it, says what it means for the player: green pays, red costs, grey good to know,
  navy your own ship, with a 🚢 (2027-01-02, after « the green, blue and white mixes are not really helping »); without an icon, a narrow band. The promise
  fills a thin gauge under its words, never the box itself: half a green box read as a green tab. One
  piece of information = one drum: icon, words, arrows and days turn together, so they are never split. The money is the biggest thing on
  the left, the debt under the name is plain print, with a thin bar up to the credit limit and what is left to
  borrow (his pick 2026-12-29). The reputation zone is not on drums: it is printed, set apart from the money by three rivets in a
  column (« one line of poincons », 2027-01-01), the star, then two named bars (his pick 2026-12-24, [13](mechanics/13-reputation.md)). The star is gold, like every ★ of the game,
  faceted with a polished medallion under its number (2027-01-02, after trying white and cream: « it needs to be golden », « less goofy but still golden »). The
  blocks are lamps in one dark slot, the same on every material, by day and in dark mode: lit = it counts, dim = it does not, dark = empty; its width is fixed and it may not push the news. What you
  press (📰, the four time keys, ☰) is a raised white key, its picture in ink, except 📰: the front page of the newspaper, in the newspaper's own
  paper, with its title (2027-01-02: « make the journal's button of the color of the journal »); the speed in use is a navy key pressed in, the default speed has a red line at its foot.
  Nothing appears or disappears out of thin air: a drum turns, a tile flips, a box opens or closes pushing its neighbours (`drum`, `unroll`), and changes in place
  with animations off. A sound only for a big sum and for each day, at every speed (owner, 2026-12-30), softer at speed 3; never on top of another sound: what brings the money is heard first
  (cash register, purchase ding, pump), then the tiles flip (owner, 2026-12-25). Space is said in the pause button's hover bubble and nowhere else
  (« let's stop this obsession everywhere with space »), and the pause is a pause sign, never a stop. In dark mode the paper stays pale, a little dimmed, and the keys turn night blue, the one in use cream.
  The world news come first: nothing in the ribbon may squeeze them. The pen's paper is an option, off by default (owner, 2026-12-24): it
  only takes the room the news leave, and nothing may be told there only.
- Moral compass (`ui/seaorder.js`, `ui/moralcompass.js`, owner's pick 2026-12-24): a turning compass band behind glass on a paper card. Any scale
  the player reads shows its real points: he could not tell « what value is each bar ». The name is printed; the value and the cause of its moves are on a
  white flipping tile like the ribbon's money (owner, 2026-12-29), the effects on small drums like its news (owner, 2026-12-27: « the new news box design needs to be
  applied to the moral compass boxes too », before, « the value of the moral compass could be a white drum »). At rest the card is one small line, the whole one
  opens over the map when pointed at (owner, 2026-12-29: what is only sometimes useful takes little room). Teal wedge = its neutral point. Purple and gold say the side it
  moves to; a green or red band only the effects (good or bad for you). Drawing rules: [10](mechanics/10-world-events.md).
- Logo (`web/js/ui/brand.js`, owner's choice): the sunset-anchor seal crowning a sea-chart plaque, name in Stardos Stencil
  (`web/fonts/`, OFL), tagline "Your fleet awaits, Captain" in English in both languages. One master anchor (`anchorShapes`)
  for the logo, app icon, cursor stock and Steam assets; the "Ancre" company emblem (`logos.js`) is a separate drawing.
  Title card, intro and credits draw the plaque with `brandTitle` (`data-no-tr`). Icons and the logo-only Steam assets are
  made by `node tools/brand/render.mjs` (Playwright, not in CI) into `web/icon.svg`, `web/icons/` and `store/`
  (`store/README.md` says which file goes in which Steamworks slot). Ask the owner for direction before drawing new art.
- Dark mode (owner's pick 2026-12-22, `ui/darkmode.js`, `css/dark.css`): a new panel is dark without doing anything, provided that
  (1) its colours are in `style.css`, not in the code; (2) a light text laid on a colour is written `#fff`, not `var(--paper)` (paper
  turns dark); (3) a status colour used as a fill is written `var(--good)`, `var(--bad)`…, so it darkens under white text; (4) a drawn
  object that must stay as by day (brass, cardboard, the control panel, the newspaper, the top ribbon's drums and the pen's paper) is listed in `OBJECTS` and gets its dark ink back in `dark.css`; (5) a pale
  colour kept in a variable of the panel (`--pf: #cfe7d7`) stays pale at night: give it its night value in `dark.css`, or cream text lands
  on it (the shareholders' promise, 2026-12-22); (6) it has been looked at once in dark mode, in each of its states. On the map, inks come from `ui/mapink.js`. Icons keep their black outlines in dark mode (owner,
  2026-12-22: « keep the black outlines of icons intact »): never recolour the icon font there. An almost black icon gets a thin light edge outside its
  outline, at night only (his pick, 2026-12-23: music, anchor, coal, crude oil, bomb, guards, shady lot, scenes; 2026-12-24: the embargo scales and the bank):
  add a new one to `EDGED` in `tools/icons/build_colr.py` and rebuild the font. The control panel's steel goes dark too, its keys, lamps and
  names stay lit (his pick, 2026-12-24).
- Map (owner's rule 2026-12-22, « You added things... »): clearer means taking away. No country names unless the player turns them on (☰ → Affichage), nothing new at a port or a
  destination; what is added shows only when asked for (a ship's contracts, while its Contrats tab is open). A ground style never
  carries a rule: zones, ice, embargo rings and port statuses are drawn over it and must read on each of the eight grounds
  (Classique, Carte marine, Pixel, Pixel fin, Pixel HD, Papier découpé, Politique, dark), with the seasons on and off.
- Pirate zones (owner's picks 2026-12-23, `ui/mapzones.js`): dark water and a black cloth flag, never a tint with an outline; the
  limit is a fade, and the colour must start before the real limit, never after it (rule 1). On the pixel maps it is
  see-through steps, never opaque dark dots on a bright sea (they read as a mesh). Red over the sea belongs to the
  pirates. Anything new drawn on the map at sea is looked at once on dark water too (by day it takes `nightInk` there).
- Coral reefs (owner's picks 2026-12-23, `ui/mapreefs.js`): a coral lagoon, never a sea animal as its sign (« I fear the turtle
  would lose the sense from it »). The sign must look « less fun, more "to preserve" »: a reserve flag, one
  pale coral on green (his pick), no bright bouquet. Nature to protect has one green (#2e8c4e) and one coral (`coral` in
  `ui/mapflag.js`): reef flag, line and tag of the fragile-coast ports (« harmonize your green flag with their green line »). A bleached reef is grey, lagoon and flag (« should be greyer »). Open water between the banks, with a few atolls (« a bit less reefs »): sand must show
  between the palms, a plain green ring reads as a pea pod. The coral itself is patches of green and sand under the water, a few pink spots, as
  seen from a plane (his pick 2026-12-24): small corals of every colour were too much, the turquoise stays (« keep most of the sea color »).
  Pirate waters must catch the eye before a reef. Banks never overlap (they read as camouflage), and thin out under a route; turquoise at sea belongs to the reefs.
- Moving sea (owner's picks 2026-12-23, `ui/mapsea.js`): four looks at the player's choice, each readable on the eight grounds, with its
  own colours per ground. The sea is rough only around real storms (rule 1). Drawn waves stay clear of coasts, ice, port dots and
  names; long, almost straight crests (short curved ones read as seagulls), never a loop at the tip (it reads as wind).
- Ocean currents (owner's picks 2026-12-26, `ui/mapcurrents.js`): threads of water, moving arrows or none, at the player's choice. Never
  white on a pale sea (it reads as foam), never over the land; the waves make way. The panel says they are only a picture, as long as no
  rule reads them (rule 1).
- Storms (owner's picks 2026-12-23, `ui/mapstorm.js`): seen from space, the same smooth clouds on the eight grounds; white lightning; no
  ring, no line, no tint (the force colour is for the tag). Drawn as wide as the real wind zone, never narrower (rule 1). Anything that
  comes and goes on the map does it as the rules do (a storm gathers and tears apart, it does not pop). Anything that moves with the
  game's hours glides between two hours (`frac`), as the ships do. Clouds turn with the clock (`TURN`, his pick of
  2026-12-29): a turn in 28 s at speed 1, 11 s at speed 3, 36 s on pause; a storm is too short on screen for a slower one to be seen.
- Portraits, anime style (owner's picks 2026-12-24: « i'm not a big fan of the current faces », then 1990s anime, then « they look awsome! »; they replace the
  flat faces of 2026-12-22): leaders, advisors, the ship broker and the player's captain share one style: the face of a 1990s anime (own
  proportions, sharp jaws, real ages, never everyone young and pretty), black outline, flat tones, a backdrop with the light and the
  place of the person, brought down to pixels. Two sizes of each, both good enough to stand alone: 160 × 160 and 80 × 80 (« We'll propose 80x80
  or 160x160 each »); in 80, eyes and mouths are redrawn by hand, never left to the reduction. Wooden frame (brass for the broker: he keeps a
  shop, he does not advise). No soft « 3D » shading (refused 2026-12-22). Everyone who speaks is animated.
  Doña Lucía keeps her bare shoulders, her neckline and all her drawn lines (« dont correct lucia's lines. what a prude »), a knife at
  the edge of the frame (blade up, tilted and curved, or it reads as a candle; it moves a little while she talks, like Zafir's falcon) and
  the sunset on her hair; Petruța keeps a poker face, level gaze, flat brows, no smile, no teeth, clear BLUE eyes that show from afar (« Petruta
  has blue eyes »), blinks rarely; Prince Zafir a full beard, stern brows, no smile; Viktor's brows never move; Max shows the bracelet of his
  watch, not its face, and is an archetype, never an actor's likeness. A new person follows the style, and he sees the picture before it
  ships. The stills are painted by ElevenLabs from a text description, on his credits: **ask him before every generation**; pixels, corrections
  and animation are done by code, for free. How they are made: `docs/mechanics/01-architecture.md`.
- Portraits, comic style, **the default** (owner's picks 2026-12-24: « i fear some people might not like anime style », « Seafaring is great, it
  keeps consitency with the anime style », then, once the whole set was in front of him, « they actually look better than the anime, and more on
  point about the style. Make them the default »; the anime stays as a choice of the menu): the same people and the same captain as an old
  seafaring adventure comic: inked grown-up faces, normal eyes, old printed colours. In 160 × 160 **only**
  (« they work in 160, unlike anime, they don't work in 80 »): never reduce one to 80; where 160 does not fit, show a close-up of the face, cut
  out of the 160. Every rule above about a person holds in every style; each keeps their own place, light and skin tone (not everyone at sunset).
- Portraits, sailor tattoo style, a third choice of the menu (owner's picks 2026-12-24: « Something that would move quite much away from this? », then
  the whole set, card « Yes, add them »): the same people as the flash sheets on a port tattooist's wall. One thick black line, few flat inks (red,
  green, gold, blue), solid black shadows, plain cream paper with no backdrop, and two or three small emblems that belong to the person (Lucía's
  rose and swallow, Viktor's iceberg and anchor); each keeps their own skin tone, never the colour of the paper. In 160 × 160 and in 80 × 80:
  small places show the whole picture in 80, eyes and mouths redrawn by hand, never a close-up.
- The player is the old captain of the films (owner's picks 2026-12-22, « we understand it's a personification ») or, since 2026-12-30, the red-haired
  captain (« female versions of the captain »): one man and one woman. Same style
  as the other portraits since 2026-12-24: one clear mood per picture, charisma (a hero, never an extra), the emblem on the cap (it can be small),
  the company colour on something worn or held. A cast of different people was refused. His eight moods (`ui/captains.js`): jolly, proud,
  fierce, shady, angry, tired, sleepy, scared (four on 2026-12-24, « for now »; the four others again since 2026-12-27, « we need to also generate
  the other 4 captains that we used to have »). Hers, four for now: jolly, fierce, angry, sleepy, in the same scenes as his.
  She is about forty, weathered and freckled, green eyes, no make-up, fiery red hair loose and blown to one side, a scarf in the company's
  colour. In anime she alone is drawn in the style of today (« I would have liked to see a more modern anime style for her »), which makes
  her look younger (kept by the owner); everyone else keeps the faces of the 1990s. Freckles and green eyes are lost by every reduction: put back
  by hand (`tools/portraits/herstills.py`). The films show the captain the player picked, him or her (owner's pick 2026-12-30): `skipper` of
  `ui/bigfilm.js`, set by `bigFilm` from the `captain` option of the scene.
- A portrait the player picks from is always shown whole, at every screen size (owner, 2026-12-27: « The captain's portraits are cut on the image
  selection », « on the gaming creation, all portraits should be displayed », « also the other rival's portraits »): `whole` in `fitFace`. The
  close-up of the comic is for small places where nobody chooses.
- Text font (owner's pick 2026-12-01): Saira (`web/fonts/`, OFL, variable 100–900, latin and latin-ext) for all plain
  text, numbers, buttons, tabs and the map's port names: `--sans` in `style.css`, `SANS` in `map.js`, credited in
  `credits.js`. Titles and names stay in Stardos Stencil. A new font stack or canvas `font` uses these, never `system-ui` alone.
- Newspaper (owner's pick 2026-12-23, « a more classical style »): its page alone has its own type, `--gothic` (Manufacturing Consent) for the title and
  `--press` (Tinos, the free twin of Times New Roman, owner's pick 2026-12-26: Old Standard TT was « too round ») for the text, ship names
  included; its headlines take the game's title type like the end-of-game paper (owner, 2026-12-27: « Apply the end game font as the main titles »); black ink on cream, thin rules, double rules under the title and at the foot, no boxes, no pun headlines. Colour comes only from the pictures, the leaders' usual portraits, the companies' names (darkened to stay readable), « Pour vous » in
  teal and red for what costs the player. The parrot is an ink printer's mark, never a coloured mascot there. Short lines: a heading and one sentence, the rest on hover.
- End credits (`web/js/ui/credits.js`): film-style roll on `musique/generique.mp3`, every game animation fading in
  and out around it (captions use the player's own figures), its song played even with the music off (owner, 2026-12-31), after the victory screen and from the title screen (link shown only once a game has been finished, owner's pick). No scene names under the extracts; they fade in, drift slowly and fade out.
  `AUTHOR` holds the name shown for the author; add a scene to `NOT_ALONE` if it cannot draw without game data.
- Icons (owner's pick, "smooth" style: ink outline, flat fill, one shade, one highlight): the code keeps its emoji and
  the colour font `web/fonts/pda-icons.woff2` (COLR, `unicode-range` limited to the game's emoji) draws each one in the
  game's style, in the DOM and on the map canvas. Every font stack starts with `var(--icons)`, every map `g.font`
  with `PdaIcons`. Drawings in `tools/icons/` (`cps.mjs` says which emoji each replaces), built by
  `node tools/icons/build.mjs` (Python fonttools, picosvg, skia-pathops). `node tools/icons-check.mjs` (npm test, CI)
  fails on any emoji without a drawing: draw it, or list it in `TEXT_GLYPHS` if it should stay plain text. Sizes: 16 px
  in 14 px text, 32 px drawings at 28 px (rail, goods tiles). Goods are grouped by ship on shelves (Markets → Goods).
  Ask the owner for direction before adding a new family of drawings.
  Never the hushing face 🤫 again (owner, 2026-12-26: « has to disappear from the whole game. I find it ugly and hardly readable when
  shrinked »): it has no drawing any more, so `tools/icons-check.mjs` fails if it comes back. In its place: 🗯 for the code of silence (a
  crossed-out speech bubble), ✉ for customs and their officers, 📋 for a fake certificate.
- Original game only: never reuse the name, art, music or screens of
  *Ports of Call*; keep only the general mechanics.
