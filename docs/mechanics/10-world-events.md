# 10 · World events and disasters

Files: `sim/events.js` (`EVENTS`, `OIL_CRISIS`, `OUTSIDE_SPILL`, `dailyEvents`), `dark.js` (`disaster`, `darkDaily`,
`CHARITY`), scenes in `ui/scenes-world.js`.

## Random world events (`dailyEvents`)

Chance 1/29 per day (`WORLD_EVENT.perDay`, ≈ one a month; 1/35 until v0.115, raised when the six price crises below joined the table so
that the other events stay as frequent as before), weighted pick among possible events. **World memory**
(`EVENT_MEMORY`): an event does not come back within 180 days, and its opposites (`against`: oil up/down,
record harvest/drought, China stimulus/slowdown, container rush/overcapacity/recession/recovery) are
excluded for 120 days after it (`state.lastEvents`), so the news never says one thing and its contrary
weeks apart. The daily roll is unchanged, so the frequency stays the same. Ending events
(canal reopened, strike over, refinery crisis over) are announced. Events that tell a story with no end of
its own carry `after` (days, text): the close is posted to the news weeks later (`state.followUps`), and only
says what the market already does (prices and the fuel premium revert on their own): oil tension → calm (30–60 d),
refinery breakdown → restart (14–30 d), drought → rains (60–120 d), steel spike → settles (45–90 d). A Suez
closure keeps its cause (`canals.suez.why`) and reopens with the matching story (`SUEZ_CAUSES`). After an event freight is clamped
to `FREIGHT_MIN/MAX` and cycle to ±0.45. Each event returns a title/text for news and a scene id.

**A closed activity felt everywhere** (owner's pick 2026-12-22, [06](06-trade-tenders-finance.md) « Follow-ups »): when a port that exported
steel, refined products or grain stops, `state.sequels.world` owes the world an event, which takes the place of the next random
one: « Flambée de l'acier » (`acier`), « Le fuel se fait rare » (`raffinerie`) or « Le grain se fait rare » (`secheresse`), same effects
as the usual event, told with that port as the cause (`run(state, rng, cause)`; its own `after` and tender reason `why`); « Le grain se fait
rare » stays a grain story: no coffee, fruit or meat, no extra pirates, two grain tenders. It waits
while that event is blocked by `EVENT_MEMORY`, and is dropped if the activity reopens first.

**What it means for you** (owner's request): every event also returns `you`, one sentence on what it changes for the
player (good or bad to carry, buy or sell: "les céréales à bord se revendent plus cher, mais en acheter coûte plus ;
le fret vrac paie un peu moins."), shown after "Pour vous :" in the news (the newspaper's front page, `ui/newspaper.js`), the hover bubble of its chip in the top
bar (« En ce moment », `ui/worldnow.js`: the event's chip stays while its story lasts, until its `after` closing news,
else 60 days) and the event scene (`.scene-you`). Each event's news item carries its id (`ev`), and so does its pending
close in `state.followUps`. No toast (owner's pick, 2026-11-29): the chip appears and the newspaper's tag glints.

**Which scene** (`EVENT_SCENES` in `ui/scenes-world.js`, keyed by event id): with ☰ → Scènes « Événements du monde » on,
the news note of an event plays its scene. The pirate wave (id `pirates`, « Vague de piraterie », owner's ask 2026-12-09)
plays the `pirates` scene (`ui/piratescene.js`, redrawn 2026-12-23, three shots): the lookout of a merchant ship (nobody's in the
game) hears a rumble, his coffee shakes, he takes his spyglass; a real wave rolls in, boats full of pirates surfing down it, and
lifts the ship; the foam draws back over the party: the band seen from behind as pure shadows, singing in front of the sunset, the
stolen ship at anchor under a black flag. Two musicians on the left (a fiddler
with a parrot on his shoulder, an accordion player) and, since 2026-12-23, four pirates on the right (`ui/pirateshades.js`)
who bring to mind the pirates everybody knows without copying one (owner: « look like famous pirates without taking any legal
risks »): a barefoot youth tosses a straw hat and spins it on his finger; a captain with a hook, a plumed hat, long black curls and
two cigars at once (J. M. Barrie's 1911 book, public domain); a tipsy rover with a battered cocked hat over his headscarf, long
hair, a sabre, limp wrists and a bottle, who loses his balance every six seconds and catches himself (owner, 2026-12-23: « a bit
sparrowy safely »: the gait and the hands do it, the left arm held out for balance with the hand hanging from the wrist; no red bandana, no beads or trinkets in the hair, no plaited beard, no compass, no
bird tattoo); a very tall captain with a high collar and a long cape in the wind raises a goblet. Keep it that way: only
things every pirate story shares, never a known costume, scar, emblem or weapon.
Each wave draws one of two settings at random (owner's pick): the beach of their cove with a driftwood fire and an open chest,
or the jetty of their hideout with barrels and a swinging lantern; a note's `variant` (`'plage'`, `'ponton'`) can
force one. The scene plays Clement's song « Toast Beneath the Moon » in place of the music (`SCENE_SONGS`, doc [01](01-architecture.md)).

**Shortages and surpluses bring opportunities** (`asks` on an event, or returned by its `run`; `eventOpps` in `trade.js`): a drought opens one
cereal tender ("la sécheresse a vidé les silos", a city in need) and one for coffee and cocoa or for fruit and meat (`THIRST`, an even
draw; only six ports buy coffee, so when none is drawn the ask falls back, `or`, on fruit and meat: coffee about four times in ten), a steel spike one steel tender, a refinery
breakdown one refined-products tender, a record harvest two cereal bargain lots ("silos pleins"). Forced past
`TENDER.max` / `LOT.max` but within the open cap `OPPS`; the ports actually opened are added to `you`
("Appels d'offres : …", "Lots soldés : …"). Serving such a tender brings the city's thanks ([06](06-trade-tenders-finance.md)).

**They stir the order of the seas** (`ORDER.world`, `worldPush` in `sim/order.js`, owner's pick 2026-12-15: « if there's no
Shadow player or no respect player, it's just sitting there… influenced by the random events that seem to impact the world
order, shortages, pirates »): a hard-times event pushes the gauge `step` (3) points toward the Mafia star, a good-times event
3 toward the gold star (« order » column below; a Suez closure only when its cause is the Red Sea tensions, the foreign
tanker's spill ▲ because controls get tighter). Only while the gauge is in Équilibre (40 to 75), and never out of it (the
move stops at the edge): the stages stay in the companies' hands, so the silver line, the sanctions lift, the emergency
council and the pirate zones waking never come from the news. No company is behind it: it adds to nobody's pull. The move
is a cause of its own in the month's list (the event's id, `moveOrder(state, id, null, d)`), and `you` gets « L'ordre
des mers recule un peu. » or « … se raffermit un peu. » before any tenders or lots. Paper estimate with no company
moving it (a toy walk of the event draw and the monthly drift, not a game run): about 7 pushes a year, mostly between 52
and 63. The random stream is unchanged (no new draw).

| id | weight | Effect |
|---|---|---|
| petrole_hausse | 3 | crude ×1.2–1.45, refined follows ×0.85 of the move; order ▼3 |
| petrole_baisse | 3 | crude ×0.7–0.85; order ▲3 |
| raffinerie | 2 | fuel premium ×1.12–1.25; order ▼3 |
| crise_raffinage | 1.5 | **global refinery crisis** 14–28 days (`state.oilCrisis`), fuel ×1.08–1.15; removes every untaken oil contract outside embargoed countries; no new oil contracts or tenders outside embargoed countries until it ends (signed contracts honoured). Not while one is running. Order ▼3 |
| recolte_record | 2 | cereals ×0.8–0.9, vrac freight ×1.1–1.22, cereal stocks ×1.5; order ▲3 |
| secheresse | 2 | cereals ×1.15–1.35, coffee and cocoa ×1.1–1.2, fruit and meat ×1.05–1.15 (`DROUGHT`), vrac freight ×0.88–0.95; pirates × 1.5 in Aden and Guinea for 60 days (`PIRACY.drought`); order ▼3 |
| pirates | 2 | **Vague de piraterie**: one active zone × 2.5 for 28–56 days, or (40 %) a dormant zone wakes for that time (`PIRACY.wave`, [09](09-sea-risks.md)); end news; order ▼3 |
| chine_relance | 2 | ore ×1.12–1.3, coal ×1.08–1.2, vrac freight ×1.12–1.3; order ▲3 |
| chine_ralenti | 2 | ore ×0.75–0.88, coal ×0.82–0.92, vrac freight ×0.8–0.9 |
| acier | 2 | steel ×1.15–1.3 (→ repair costs) |
| boom_conteneurs | 2 | container freight ×1.2–1.45, divers ×1.05–1.15; order ▲3 |
| recession | 1 | all freight ×0.8–0.9, cycle −0.15…−0.25, ship index ×0.9, manufactures/machines ×0.92; pirates × 1.5 everywhere for 90 days (`PIRACY.recession`); order ▼3 |
| surcapacite | 1 | cycle −0.15…−0.3, ship index ×0.93 |
| reprise | 1 | cycle +0.15…+0.3; order ▲3 |
| suez_ferme | 1 | Suez closed 6–28 days, liquid ×1.12, container ×1.1 freight; order ▼3 when the cause is the Red Sea tensions |
| panama_secheresse | 1 | Panama draft limit 10.5–12 m for 30–90 days; « Pour vous » says so when none of your ships is too deep |
| greve | 2 | dock strike at a random port 4–14 days: loading/unloading wait for the end (map: thin mustard line under the port's name; date on the port card) |
| guerre_automobile | 1 | **Auto trade war**: cars and trucks at an unstable price for 60–120 days (below) |
| guerre_machines | 1 | **Machinery trade war**: machinery, 60–120 days; engine repairs follow its price |
| guerre_manufactures | 1 | **Manufactured goods trade war**: manufactured goods, 60–120 days |
| guerre_acier | 1 | **Steel trade war**: steel, 60–120 days; hull repairs follow its price |
| guerre_bois | 1 | **Timber trade war**: timber, 60–120 days |
| hiver_incertain | 4 | **Uncertain winter**, starts November to February only: LNG, LPG, fertilizer and chemicals, 45–75 days |

**Price crises: unstable prices** (`CRISES` in `sim/events.js`, owner's pick 2026-12-31). The six events above move no price: for their
goods the world price moves `SHAKEN.k` = 3 times more each day (`volOf`, [04](04-economy-market.md)), up or down with the same odds,
until a drawn date (`state.market.shaken[good] = { until, why }`, `why` = the crisis id; a later crisis never shortens an earlier date).
Each crisis is built from its `CRISES` line (`crisisEvent`): title, icon, goods, days, months, weight, news and end text; « Pour vous »
gives the date and says a contract pays a fixed price. The end is announced (`followUps`). They exist for the goods no other event
touched (cars, trucks, timber, fertilizer, chemicals, LPG, LNG; machinery and manufactured goods only in a recession). Each trade war
comes about once every three years, the winter about one winter in two and a half (weight 4 over four months). Each has
its film (`ui/bigswing.js`, [01](01-architecture.md)), in the small screen: none of the six is in `BIG_EVENTS`. In the top bar a drum per crisis shows its icon, title, days left and your ships carrying its
goods (`ui/worldnow.js`). Before buying such a good the trade card and a window warn ([06](06-trade-tenders-finance.md)); a regular
line asks first, the captain never buys one ([08](08-voyages-routing-ice.md)).

**Outside tanker's oil spill** (`maree_noire`, owner's pick 2026-11-30): a foreign tanker runs aground near a random
fragile-coast port (not frozen). No company of the game is at fault, so the port stays open (owner's call 2026-12-01:
only the polluter is sanctioned, [09](09-sea-risks.md)) and nobody loses virtue. It is drawn apart from the table above, every day
once its 180 days of memory have passed (`OUTSIDE_SPILL.perDay` = 1/1280, so about one every four years: 180 + 1,280
days; owner's call, once a year was too often), so it
adds to the other events without making them rarer. Announced in the news ("Pour vous": the port stays open; a spill by
one of your own tankers on a fragile coast would close it to your unreinforced tankers for a year); scene `pollution`,
variant `etranger` (a neutral hull, not the player's colours). Controls get tighter: order ▲3 (`ORDER.world`, above).

**A reef bleaches** (`recif`, owner's picks 2026-12-23, [09](09-sea-risks.md)): drawn apart in the same way (`REEF_EVENT` in
`sim/events.js`, `REEF.perDay` = 1/915 past the 180 days, so about every three years), on a healthy reef: a heat wave (`REEF.heat` 60 %:
variant `chaleur`, no scene, a message with « Voir ») or a foreign tanker (variant `etranger`, scene `pollution`). Nobody is
at fault. It opens the replanting card; the order of the seas does not move.

**Events a player sets off** (the blacklisted company's yearly big job, [11](11-grey-black-trade.md), `sim/bigjob.js`):
on the date announced by the rumour, a delivered big job fires one of three events through the same code as the random
ones, so screens, scenes and the AI read them as usual: Suez closed 21 days (`closeSuez(state, days, why)`, the
`suez_ferme` effects and its `tension` scene; the random event calls it too), the stolen crude (`oilGlut(state, days, k)`:
liquid freight × 0.75 at once, `state.oilGlut` until the end, which gives back the part the market has not yet taken
back by itself, `FREIGHT_REVERT` = 90 days in `economy.js`; event id `brut_vole`, scene `oilDown`, chip « Fret
pétrolier ▼ » in « En ce moment ») and a 7-day strike in the target's home port (`state.strikes`, event `greve`). Each
sets `lastEvents` so the same random event does not follow at once. Until the date, « En ce moment » shows a chip per
rumour (icon of the job, « Rumeur · Suez / pétrole / port », days to the date; hover: the rumour).

**Hurricanes on ports** (`sim/hurricanes.js` `portStormHour`, owner's pick 2026-12-14): every hour, the forecast track
of each tropical storm of force ≥ 10 is checked 24 hours ahead (`HURRICANE.warn`); when the eye will pass within a third
of its radius of a port (`near`, nominal force ≥ 10), the port is announced closed: `state.portStorms[port]` =
`{ storm, name, force, warn, from, until, backlog, hit, open }`, closed 1–2 / 2–4 / 4–7 days at force 10 / 11 / 12
(`days`, drawn at the warning and final). About ten closures a year (Shanghai about four, Busan, Hong Kong, Nampo,
Chittagong, Manila about one; Houston every 2–3 years with the western Caribbean zone, [09](09-sea-risks.md)).
- **Warning** (24 h): news, a note to the companies concerned (home port, warehouse, a ship docked there, sailing or
  planned there), the important notifications, a chip in « En ce moment », a mark under the port's name on the map
  (`portmarks.js` kind `storm`: an ultramarine `#2424b8` line, and on hover a tag with the map's swirl, three arms
  round an eye; the meteorological symbol read « S » or « 2 » at 16 px), a tag in the Set sail list and a line in the departure risks.
  Ships may still leave. **Force majeure**: every contract from or to the port has its deadline pushed back by the
  closure length, at the warning.
- **Closed** (`portClosed`, `closedWhy`): no departure (`actions.launch`), a planned departure waits (`busyWhat`
  'abri'), loading and unloading under way stop and resume at reopening, ships arriving anchor off the port
  (`voyage.anchor`, idle burn) and enter at reopening. A warehouse there pays the roof bill of a storm
  (`depotStormHit`, `DEPOT.damage` share, [06](06-trade-tenders-finance.md)). The note plays the film `hurricanePort`
  (scenes thread, `ui/bigclime.js`: city for a size ≥ 4 port, tropical otherwise; your docked ship if any) when
  that scene exists and ☰ → Scènes « Ouragans sur les ports » is on.
- **Backlog**: from reopening, loading and unloading take × 1.5 (`backlog`) for as many days as the closure lasted
  (`handlingDelay`, called by `actions.startBusy`). The port page and the departure's risks say so.
- **On the map** (`ui/mapstorm.js`): storms seen from space (owner's pick 2026-12-23: « The space look is great […] winterstorms
  look particularly amazing », over thunderclouds circling the eye). A tropical storm is a dense mass with three arms and, from
  `HURRICANE.force`, a dark eye; the others are a long comma with torn patches in the cold air behind it. Clouds go from white at
  force 7 to storm grey at 12 (owner's pick 2026-12-14); the force colour lives only in the tag. No line at the edge (owner's pick
  2026-12-14, « B. No line ») and no tinted halo.
  - **Size** (rule 1): drawn as wide as the zone where its wind blows (`s.radius`, measured on the globe by `stormForceAt`). The map
    stretches east and west away from the equator, so the drawing is widened by 1 / cos(latitude) (`stretch`): × 1.5 at 49°. Until
    v0.102 storms were circles, and a ship could be in force 8 wind outside the drawing. Same width for the rough sea around them.
  - **Dark sea under it**: `SPACE.dark` in `ui/mapstormspace.js`, softer than the first sample (owner, 2026-12-23: « Are their contrast
    color under it too dark though? »); it fades out just past the danger zone.
  - **Birth and end** (owner's ask 2026-12-23: « any idea on how to make them appear disappear? »): they follow the rules. The wind
    rises for `STORM_RAMP` (18) hours and falls for the last 18 (`sim/events.js`): loose clouds gather, a spiral shows through them, the sea darkens, the
    eye opens last; at the end the eye closes, the clouds tear into streaks, the sea clears. At least 2 seconds each on screen
    (`LIFE.least`), because 18 hours last 0.75 s at speed 3. Streaks stay while the simulation still keeps the storm (`LIFE.rest`: a weak
    wind blows there until the next daily tick). The tag and the track come at once, before the clouds: they are the warning.
  - **Track**: from `HURRICANE.force`, the eye's forecast (`drawTrack`: the same `stepStorm` as the simulation, so it is exact; past
    the edge of the world map it runs on straight, off the screen: up to v0.103 it came back on the other side and barred the map; up to
    72 h, an ink line on a cream halo, an arrow, ink diamonds « 1 » « 2 » at 24 and 48 h, cut around every port ring so no home ring is
    crossed out).
  - **Gliding** (owner, 2026-12-23: « they stuter when moving »): the simulation moves a storm once a game hour. Between two hours the
    map draws it on the way to its next place, like the ships (`followStorms`), with its track, tag and rough sea. The rules still read
    the hourly position. On pause it stays where it is drawn (`frame` in `ui/map.js`).
  - **Lightning** at force 11–12 (`flashes`, `bolt`): **white** (owner, 2026-12-23: « We need to put back white lightining »; light yellow
    before), two cells at 11, three at 12, each at its own rhythm: a double flash inside the clouds and a thin forked bolt. With
    ☰ → Animations off, one bolt, still.
  - **Turns with the clock** (owner's pick « A. With the clock », 2026-12-29): `TURN` in `ui/mapstorm.js`, 10° a second plus 1° per game
    hour. A tropical storm turns once in 28 s at speed 1, 20 s at speed 2, 11 s at speed 3 and 36 s on pause; the others a quarter slower
    (`winter`). `followStorms` adds it up in `m.turn`, for both drawings of the clouds; after a film or a hidden tab a storm goes on without
    a jump (`gap`). Why with the hours: a storm lasts 24 to 96 s on screen at speed 1, 3 to 12 s at speed 3. History: slowed down in v0.103
    (« i dont want rasengans every where »), three times faster in v0.104 (« The clouds are not turning at all »), and still « storms dont
    turn » in v0.112, where a turn really took 1 min 45 (winter storm: 2 min 20), not the 67 s announced: the inside of the storm gained on
    the outside, then lost it again in a cross-fade every 8 s. That lead (`LEAD` in `ui/mapstormspace.js`) is now small. Measure a turn over
    25 s or more: over 2 s the loss does not show. The water around a storm turns slower than its clouds (`spiral` in `ui/mapwater.js`).
    Never animate how tightly the spiral is wound: at birth it made the middle spin 8 times faster than a grown storm at speed 1, and
    25 times at speed 3. Loose clouds fade into the finished spiral instead.
  - Without a graphics card, the clouds from before (`ui/mapstormflat.js`, owner's pick 2026-12-16 after his satellite photo: arms, loose
    patches, dark eye, a halo in the force colour under `HURRICANE.force`, dark sea and rain from it, the weather symbol when small),
    with the same width, life, track and white lightning.
  - Design coordination's flags, still good for any change: no red or orange (pirates, embargo, company Rouge and Orange), no indigo
    (legend and shadow victory colours), no charcoal (oil spills), neutral greys (slate blue read as violet).

The refinery crisis was the owner's call to make tankers less of a safe default (owner's notes in [13](13-reputation.md)); it is
shown in news, important notifications and the tankers' Contracts tab. The AI's virtuous leaning
also avoids oil (`VIRTUOUS_OIL_PENALTY`).

## The order of the seas (`sim/order.js`, owner's pick 2026-12-08)

One gauge for the whole world, `state.seaOrder.v` from 0 (Sans loi, lawless) to 100 (Sous contrôle, under control), starting at
`ORDER.rest` = 60, which is the game as it played before, and going back on its own to its **neutral point** (`restOf`, 60 until a major action moves it, below). One rule to learn: dark jobs wear it down, good deeds build
it up, and six rules of the sea slide with it for everyone. The module only reads the state; each rule calls it where
it is computed (screen and roll agree, humans and rivals alike). On screen it is the « Moral compass » (« Cap moral » in French), a card at the bottom, just right of the ranking (`ui/seaorder.js`, below).

What moves it (`ORDER.moves`, `moveOrder(state, why, cid)`): a dark job delivered −1.5 (`onDarkDone`; a sanctioned cargo half, `SANCTION.order`), a discreet parcel
delivered −0.2 (`onParcel`), both **weighted by the company's own repetition** (owner's pick 2026-12-09, `moveShady`,
`shadyWeight`): × n / `ORDER.ramp` (12), n = its dark jobs plus a quarter (`rampParcel`) per parcel over the last
`ORDER.pullMonths` 12 months, the current one included, capped at 1; a neutral company's odd job barely moves the gauge,
a shadow fleet chaining jobs moves it in full (shown on the shadow medal page and in Viktor's stage); the big job's
event adds what its dark job did not move (`j.darkMoved`); a misdeed signed or taken −5 (`checkRecords`), a month on the blacklist −0.5 per company;
grey trade by a company not on the blacklist, full weight from the first time (owner's pick 2026-12-18, « just make it flat
for the gauge. We want this to move »): a ship taking the embargo stamp −0.5 (`stamp`, `taintShip`; a ship already
stamped moves nothing more), rewritten papers bought −1 (`papers`, `buyPapers`);
a sailor given to Viktor Grom −1 (`viktor`, his paid call, [11](11-grey-black-trade.md));
an emergency aid delivered on time +1, a dishonest shipper denounced +1 (half of the one before for each repeat by the same company within a year, `denounceK` in `sim/clients.js`, owner's pick 2026-12-24), a deed earned +5, and **respected companies** each month (`orderMonthly`, 1st of the month; owner's pick 2026-12-25): while the
gauge is under 60 (`ORDER.rest`, wherever the neutral point is), every company off the blacklist lifts it by its reputation, nothing at `ORDER.lift.from` 50, up to
`ORDER.lift.max` 1 point at 100, in a straight line (`liftOf`), and never past 60 by this; at 60 and above, as before, +0.5 per
company at reputation 90 or more (`ORDER.renown`). Both show as « Compagnies respectées » in the month's causes; the gauge's
« what lifts it » list says what your own reputation does (`ui/seaorder.js`). **While a shadow company's « Loi du silence » runs
([11](11-grey-black-trade.md)), these four, `ORDER.hush` (aid, reports, deeds, respected companies), move nothing, for anyone**: `moveOrder` drops them;
the list greys their lines, and the card's hover and the month's window say until when. A lock sabotage that blocks the Salon naval winners' parade −8 (`fireship`,
counted in its sender's pull), one foiled before it +3 (`foiled`; [15](15-victories-honours.md)). Grace's prize at the night of the
Trident: 20 points at once, towards order or chaos (`trident`, `TRIDENT.compass`, [19](19-trident.md)). Pirates supplied −8 (`supply`) and a
navy operation completed +8 (`navy`): « Pirates against the navy » below. A blacklisted company's big job ([11](11-grey-black-trade.md))
costs −10 in all: −1.5 as a dark job at delivery, the rest (`'bigjob'`, `BIG.order` minus the dark job's move) on the
day its event fires; a job dumped or late moves nothing more. A dark job or big job **caught by customs** (`darkCaught` in
`sim/dark.js`, owner's pick 2026-12-09) raises the gauge `caught` (+3) and takes as much off the carrier's pull (`cutPull`,
from its latest months, never below 0): one catch undoes two deliveries. Each month it drifts back toward its neutral point: `ORDER.drift`
(1) point a month, from above or below, near or far (a harder pull-back below 60 was tried in PR 179 and removed, owner's pick
2026-12-09: it made the line at 10 a wall that a committed shadow could never reach).
**The neutral point: the world remembers** (owner's pick 2026-12-29, `ORDER.neutral`, `restOf`, `restMove`, `shiftRest`; saved as `seaOrder.rest`, 60 in
an older save). Five major actions move it `step` (5) points to the side they push the gauge, on top of their own move: a maritime council measure when it
begins and a navy operation completed (up), the pirates supplied and the shadow's yearly big job on the day of its event (down), Grace's Trident prize (the side
she pushes). It stays there for good, always between `min` 45 and `max` 65, so inside Équilibre. What stays at 60 on purpose: the middle of the six sliding rules, the lift of respected companies (so two of them can hold a world whose neutral
point has fallen), and the start of the Shadow's percentage. The last `keep` (6) moves are saved in `seaOrder.kept` ({t, why, cid, d, to}) for the month's window.
Rule 1: each of the five says it before the choice (`restText` in `ui/seaorder.js`: council window, « Call the navy », supplying the pirates, the big job, Grace's
prize; nothing when the point is at its limit). Computer players do not count it in their choices; it always goes the way of the move they already count. Not
balance-tested: only counted again on the recorded moves of six older games (10 reached the same day or at most a month later).
**World news** (owner's pick 2026-12-15, `ORDER.world`, `worldPush`): hard times (pirate wave, drought, recession, refinery
crisis or breakdown, oil surge, Suez closed by tensions) push it 3 points down, good times (record harvest, recovery,
Asian stimulus, container rush, oil glut, a foreign tanker's spill) 3 up, only inside Équilibre and never out of it, with
no company behind (no pull). The list and why: « They stir the order of the seas » above.
**Pull** (shadow-fleet victory, owner's pick 2026-12-09): every downward move made by a company (`cid` set) is added to
its pull (`addPull`, monthly buckets in `seaOrder.pull[cid]`, pruned after `ORDER.pullMonths` 12 months; `pullOf(state,
cid)`). Upward moves never subtract from anyone's pull. The shadow fleet wins once the gauge has held at `VICTORY.shadowOrder`
(10) or less for `VICTORY.shadowHoldDays` (180 days, owner's pick 2026-12-10), for the eligible company with the biggest pull
([15](15-victories-honours.md)).
Five stages (`orderBand`), named as on the gauge card: Sans loi (under 25), Eaux troubles (25–40), Équilibre
(40–75), Surveillées (75–90), Sous contrôle (over 90). Entering a stage is announced to everyone with its name
(`orderCrossing`, `orderDaily` in `game.js`: news and a toast); the rules slide smoothly, nothing jumps at a stage.

What slides (`ORDER.slides`, value at 0 / 60 / 100, a straight line between; `orderK(state, id, v)`):

| Rule | 0 | 60 | 100 | Where | Which day's value |
|---|---|---|---|---|---|
| Enforcing port fines a marked ship | 10 % | 35 % | 55 % | `sanctionRisk`, `sanctionPreview` (`sim/shady.js`) | departure day (`voyage.seaOrder`) |
| Customs find a parcel or a dark cargo | × 0.5 | × 1 | × 1.4 | `detectionChance(…, ok)`, `darkDetect` | taken with the cargo (`customsK`) |
| Chance of a customs bribe | +15 points | 0 | −20 points | `BRIBE.order` (`sim/bribe.js`, [11](11-grey-black-trade.md)); above 75 the officers who know you are replaced | the day you answer |
| Worn ships inspected | × 0.6 | × 1 | × 1.4 | `inspectionOdds(…, ok)` (`sim/incidents.js`) | departure day |
| Pirate attacks | × 2 | × 1 | × 1 | `piracyRisk(…, ok)`, `piracyHour`; under 40 and 25 dormant zones wake (`zoneOn`, [09](09-sea-risks.md)) | departure day |
| Insurance premium | × 1.3 | × 1 | × 0.85 | `premiumPerDay`, `fleetPremium` | paid day by day |
| Premium contracts on offer (trust 40+) | × 0.7 | × 1 | × 1.3 | `makeContract`, port offers only | the day's offers |

Premium contracts: below 1, a premium offer does not appear with odds 1 − k; above 1, an ordinary offer is drawn again
with odds (k − 1) / (1 − `PREMIUM_SHARE`) (29 % of open offers are premium at rest). At 60 nothing draws a random number
more than before. Rule 1: a standing order remembers the order of the day it was given (`orders.seaOrder`); the ship
never sails into a marked-ship fine or a pirate zone once the gauge has reached a more dangerous stage (`orderBand`, the ones
announced to everyone) than that day's, unless the player accepts it when the captain calls (`captainStep` in
`sim/orders.js`, [08](08-voyages-routing-ice.md)). Sea patrols, the transponder gap and the papers trace do not read it.

### Pirates against the navy (`sim/supplies.js`, `sim/navy.js`, owner's pick 2026-12-28)

Two jobs of the same weight that pull the compass in opposite ways, so that the Shadow and Respect have something to do about it instead of
waiting. NOT balance-tested.

| | Supplying the pirates (`SUPPLY`, [11](11-grey-black-trade.md)) | Helping the navy (`NAVY`) |
|---|---|---|
| Who | any company at ✮4 with a gang (`star`) | the most respected company off the blacklist, reputation 75 or more (`rep`); it refuses, or says nothing for 15 days (`answer`), and the next one is asked |
| How often | once every 90 days per company (`every`) | one call every 90 days for the whole world (`every`); « Appeler la marine » starts one without the call ([14](14-rivalry-takeovers.md)) |
| Target | one of the nine pirate seas, a sleeping one wakes | a pirate sea, or a gang port outside the four embargoed countries |
| To carry | one load, on an empty general cargo or container ship, past the pirates' flag on the map | 3 cargoes (`cargoes`) in 60 days (`days`), to the port itself or to one of the 3 (`ports`) nearest open ports within 1,200 miles (`near`) of the sea |
| Pay | 2 % of the company's worth, 4 to 16 M$, and 20 % of every ransom paid there | ordinary freight for each |
| If it works | attacks × 2.5 for 45 days (`PIRACY.supply`), your own ships spared | no pirates, or no gang, for 180 days (`gone`) |
| Compass | −8 (`SUPPLY.order`) | +8 (`NAVY.order`) |

- **The last one wins**: supplying a sea the navy has cleaned brings the pirates back (`supplySea`), and the navy ends a supplied wave
  (`quietSea`). A supplied sea never adds to a wave already there: the stronger of the two counts.
- **The navy's cargoes** (`navyPlan`): each fits the hold of one of your ships (`fill` 0.85) that can deliver it within 65 % of the time left
  (`reach`), another ship each time, then one of them again from where she will have delivered, among manufactured goods, grain, machinery, trucks, fruit
  and refined oil (`goods`; refined oil only when it costs nothing to « Mers propres », `oilDays`, and never for a company at reputation `REP_BASE_CAP` (95)
  or more, or in its Respect countdown, `noOil`, because oil costs virtue when loaded; if its other ships cannot carry the three in time, oil comes back). They are ordinary contracts with `navy` set, reserved for you (`cargoOpen` in `sim/economy.js`), paid without
  dispute. They are not aid: no virtue, nothing for « Main tendue ». A lost one is offered again while time is left. One missing at the
  deadline: nothing changes there; late, it costs the trust of any late delivery.
- **Two of them win « La plus respectée »** once its countdown has started (`VICTORY.repNavy`, [15](15-victories-honours.md)).
- **A gang port freed** (`gangHere`, `state.gangsOut`): no parcels, stolen goods or rewritten papers there for anyone meanwhile.
- A ship at sea keeps the risk of her departure day (rule 1), as for every pirate zone.
- State: `state.navy` (`next`, `call`, `ops[]`), `state.supplies[]`, `state.piracy.quiet`. A « Libérer un port » still running in a save from before
  v0.110 goes on as an operation against that port (`fillDefaults`).

### Special jobs: what the gauge opens to everyone (`sim/seajobs.js`, `ORDER.jobs`, owner's pick 2026-12-22)

Outside Équilibre the gauge opens a contract that pays more than usual, against a risk written on its card. Why: only the
council seat and a blacklisted company could act on the gauge; everyone else watched it. Every figure is a proposal accepted
by the owner on the card, **not balance-tested**.

| | Convoi de danger (under 40) | Cargaison d'État (over 75) |
|---|---|---|
| Pay | × `convoy.pay` 1.5 of the ordinary contract | × `state.pay` 1.3 |
| Risk | `convoy.odds` 1 in 3 of one pirate attack | inspected for sure at its port of arrival |
| Avoid it | armed guards or the anti-piracy protection (they do not lower the odds of an attack, they win it or limit it to looting) | repair the 🏛 defects before signing |
| Refused to | nobody | a ship with an active embargo stamp (`contractBlock`); rewritten papers pass |
| How often | one every 45 to 75 days in Eaux troubles, 22 to 38 in Sans loi (`every`) | same in Surveillées, Sous contrôle |

- `seaJobsDaily` (each day, after `orderDaily`): the first job comes `first` 5–15 days after the gauge leaves Équilibre, never
  more than one open at a time in the world, inside the opportunity cap `OPPS` ([06](06-trade-tenders-finance.md)). It stays `open`
  20–30 days, first come first served, then the next clock starts. Back in Équilibre, no new one (the open one stays).
- `drawJob` tailors it to a ship of a human player drawn at random (every company's ships if there is none): a port that ship
  reaches in half the opening time, a destination it reaches in one leg (`fittedContract`, `reachFrom` in `sim/prospect.js`,
  the prospecting rules). Never golden, urgent, end-of-season ice, embargoed or reserved; a shipper of reliability `client` 70 or
  more; no trust asked. A convoy's route crosses at least `minNm` 150 miles of a pirate zone awake that day.
- An ordinary contract in `state.contracts` with `special: { kind, leg, zone }`: records, lateness, payment and loyalty as
  usual. Its delivery time runs from the signature (`legOf`, like emergency aid). `ship.cargo.special` carries the risk.
- **Convoy**: the attack is worth 1 in 3 whatever the speed, the gauge and the waves, spread over the miles of its zone
  (`voyage.convoyNm`, `piracyHour`); « Corsaire » and a pirate hunt still count (`piratesK`), and the card's « 1 in N » follows. One
  attack at most, then the zone is ordinary again. A repelled one does not count for « Corsaire »: that deed lifts the gauge
  5 points, and convoys would feed it. Details: [09](09-sea-risks.md).
- **State cargo**: `stateHolding` lists the 🏛 defects (serious ones too under the council's inspection measure) noted
  before the signature; a defect born later never holds the ship (rule 1). None: « rien à signaler » in the ship's log.
- **They read the gauge and never move it** (no `moveOrder` here): the line at 10, the six-month hold and who wins « La flotte
  fantôme » are untouched.
- On screen: a card in the opportunities column (purple or gold edge, `jobCard` in `ui/opps.js`) when one of the player's ships
  can carry it, with the opportunity sound; a tag, the odds, the ransom or the repairs, and the guards' tick box on the contract in
  the ship's Contracts tab (`ui/seajobs.js`, `guardFixes` in `ui/piracy.js`: the ship leaves by itself once loaded, so the guards are
  hired there); a line on the ship sheet while it is aboard; the strip of the gauge card; the stage's announcement. A rival who takes
  a job whose card the player saw is told (`jobTaken`).
- Computer companies weigh the risk in money (`jobRiskCost`) and take guards for a convoy ([16](16-ai.md)); standing orders and the
  « meilleur contrat » advice never take one: the owner of the ship decides.
- Saved: `state.seaJobs = { on, next }`.

### Sanctions lifted when order prevails (`EMBARGO_LIFT` in `sim/events.js`, owner's pick 2026-12-09)

The mirror of the lawless side: once the gauge has stayed at `at` 75 or more for `months` 6 month-ends in a row, the
sanctions on Iran and Venezuela (`LIFTABLE` in `data/sanctions.js`) are lifted, announced `notice` 30 days ahead
(news, ⚖ important notification, departure warning). If the gauge falls under `back` 40 while they are lifted, they
come back, also 30 days ahead. On the day (`embargoDaily`): world event `embargo_leve` / `embargo_retour` (film from
`EVENT_SCENES`, chip « En ce moment »), `state.embargo.lifted` changes and untaken contracts touching those ports are
withdrawn. What switches and what stays: [11](11-grey-black-trade.md). Signed contracts keep their status (rule 1).
Russia and North Korea never lift. The chip reads « Embargo levé : Iran, Venezuela » or « Sous embargo : Iran, Venezuela », without an
arrow, and the page of Bandar Abbas and Puerto La Cruz shows `blurbFree` (`data/ports.js`) while the sanctions are lifted.
The films (`ui/scenes-world.js`): `embargoLift`, a morning at an oil terminal where the floating boom across the channel
opens (red and white buoys, the closed-channel sign of the Suez scene), the customs launch leaves with its lights off and a
tanker in the neutral hull (a ship of the world, not the player's) comes alongside as the flare
lights again; `embargoBack`, at dusk, the customs launch lays the boom across the channel under its flashing lights and
searchlight, the arriving tanker stops and turns back, and the terminal goes dark.

### The card on screen: the « Moral compass » (`ui/seaorder.js`, drawn by `ui/moralcompass.js`)

**Small, then whole** (owner's pick 2026-12-29: « it has only a situational importance, and maybe it should take less space on the screen »). At rest the card is one
line, 46 px high, at the foot of the ranking: the band around the needle (`smallCompass`: the same drawing at `SMALL.k`, cropped), the stage's name and the value's
white flipping tile, 85 % less surface than the whole card. When a move says its cause on the tile, the stage's name gives way (`.so-stage.away`). The whole
card below opens over the map, from the same corner (`.sea-order.open`), when the mouse has pointed at it for `OPEN.wait` ms (closing `OPEN.leave` after it goes), at
a touch (a second one is the click, a touch elsewhere closes it), and by itself for `OPEN.news` (6 s) when the world changes stage: the band then turns from where the
month began to today's value, and the seconds wait while a window or a film covers the map. It does not open at every move: it moves every month.

**Name.** Players read « Cap moral » in French (owner's pick 2026-12-27; « Boussole morale » from 2026-12-24 until then) and « Moral compass » in
English, in every text; « order of the seas » stays the name in the code and in these docs. News printed in a save before a change of name keep the
old one in French (their keys stay in `en.js`).

The whole card: paper, at the bottom of the screen, just right of the ranking (`#standings`) and of its height (`stepSeaOrder` reads its place and size
every frame; never lower than `LEAST`). Its look is the owner's pick of 2026-12-24: a ship's compass, its band turning behind glass in front of
one big needle. Units of the drawing: 784 across, the width of the glass on the reference screen (`WIDE`); a taller card gives a taller band.

- **The scale is the real one**: a bar every 5 points, a figure every 10, each stage as wide as its points. Shadows on the left, marble on the
  right, gold at the end (the two victories' materials):

| Stage (`orderBand`) | Value | Point of the needle |
|---|---|---|
| Sans loi | under 25 | dark purple |
| Eaux troubles | 25 to 40 | light purple |
| Équilibre | 40 to 75 (neutral point 60, 45 to 65) | grey |
| Surveillées | 75 to 90 | white |
| Sous contrôle | over 90 | gold |

- **The needle**: a two-tone diamond (stage colour, steel) that leans toward where the month goes, upright when the month is still. It leans on
  its foot, so the foot always stands on the exact value. Under 17 and over 83 (`STOPS`) the band stops and the needle walks on.
- **The two stars**: the Mafia's silver star, purple edge, on `VICTORY.shadowOrder` (10) with its silver line (at 0 without a line when « La
  flotte fantôme » is switched off), and the gold star, white edge, on 100. Out of the glass they wait in the two end posts.
- **The neutral point**: a teal wedge at the foot of the scale, outlined in cream; it slides when a major action moves it, and the needle stands on it when
  the gauge is back there. In the small card too.
- **The month's trail**: a dotted line where it stood on the 1st (`orderMonth().from`), and the bars hatched from there to now. Resets on the 1st.
- A name or a figure that the edge would cut slides a little, then fades whole; a figure under the needle hides.
- At rest the band floats a little, about two pixels a second, so ten images a second are enough; with animations off nothing moves and it is drawn only when it changes.

**The title line**, on small drums like the top ribbon's (`ui/drum.js`, owner's pick 2026-12-27): the name, then the value on a white flipping tile like the money's (`ui/flap.js`, his ask 2026-12-29), « ▼ 45 » or « ▲ 88 » once the
month moved a tenth of a point (purple toward the silver star, gold toward the gold star, never red/green). On the right what the stage changes
for everyone, one drum each, green paper when it is good for the player, red when it is bad, cream for a job: the job it opens (☠ Convois de danger, 🏛 Cargaisons d'État), then its rules with their arrow (lawless side:
pirates, insurance; ordered side: insurance, premium contracts). Nothing there in Équilibre.

**Seeing it move** (owner's pick 2026-12-12, « like we do for trust and virtue »): every move, whoever made it, flips the value's tile to its
cause (« ▼ méfait », « ▲ haut fait », « ▲ retour à l'équilibre » on the 1st), then to the new value; never over the map, no figure on the cause, no
sound. When the line is full, the name gives way for that moment and comes back once the tile has shrunk (`.so-title`, else the drums would
stick out of the card). `watchMoves` compares `seaOrder.moves` with the previous frame (and
`seaOrder.last` when the month closes), so nothing is saved for it; one cause at a time (`SAY`), the same cause merged, at most four waiting
when the game runs fast.

**Hover.** The card: « Le cap moral du monde entier : 60 sur 100, Équilibre » (the world's, not the player's own virtue), where it stood on the
1st, its neutral point, how often the stage's job comes, what it pays and risks, then the six rules of the day (`orderRules`), customs and embargo fines included.
The two stars (owner's ask 2026-12-09, « the gauge does not indicate how it can move »): what lowers it / what raises it, each cause with its
weight on the rising-bars scale (`weight`: one bar for half a point, one more each time the move doubles, read from `ORDER.moves`,
`ORDER.world.step`, `COUNCIL.order`, `SANCTION.order`, `BIG.order`), then what the stages open. The silver star's also gives the player's own
weight (`shadyWeight`: n of the `ORDER.ramp` jobs in 12 months, a parcel a quarter), which is why a few parcels barely move it.

**Click**: what moved it since the 1st of the month, by cause and company (`orderMonth`), each push in the colour of its side, and last month's
change. Then « Point neutre : 55 », the rule in one paragraph (`neutralRule`, also in the game's help) and the last actions that moved it, with their company and date.
Under it, while the shadow victory is on: « Qui l'a fait descendre (12 derniers mois) », every company's pull (`pullOf`,
`ORDER.pullMonths`), biggest first, with a purple « en lice » pill for a company that can win it (`shadowReady` in `sim/victory.js`).

In a guided first game the card stays hidden until the gauge first leaves Équilibre, or until the last card of the guide (mid-July), and appears open that day ([18](18-first-game.md)). No ⚖ anywhere on the card: it means
embargo. A new cause key for `moveOrder` gets its label in `WHY` and its short word in `SHORT`; a world event added to `ORDER.world.events` gets
both in `WORLD` (its title in the month's list, a short word on the tile).

Music (owner's pick 2026-12-11): while the gauge is under `LAWLESS_SONG_ORDER` (20, in `ui/jukebox.js`), every
player hears Clement's « The Harbour March » (`musique/sans-loi.mp3`, track `lawless` in `audio.js`, picked in
`musicMood` in `main.js`, checked once a game day). It takes over every other situation theme (victories in
sight, « La flotte fantôme » included since the owner's pick of 2026-12-13, blacklist, a rival about to win); the jukebox
and scene songs still play over it. Back at 20 or more, the usual music returns.

### The maritime council (`sim/council.js`, readers in `sim/order.js`)

The reputation leader's move. A company at reputation `COUNCIL.rep` (90) with `COUNCIL.deeds` (3) deeds, not
blacklisted, sits on the council (the best reputation if several, `seatOf`). Once a year for the whole world
(`COUNCIL.every`), it chooses one measure for `COUNCIL.lasts` (182) days, announced to everyone `COUNCIL.notice` (30)
days before it starts (news, a toast to each player, a line in the important notifications); when it starts the
order of the seas rises `COUNCIL.order` (10) points (`moveOrder(…, 'council')`). A player chooses in a window
(`ui/council.js`: three measures, « Passer mon tour » = none this year, « Plus tard » = asked again in `COUNCIL.ask`
days); a rival chooses alone (virtuous → charter, a shadow or blacklisted rival in the game → patrols, else
inspections).

**Emergency session** (owner's pick 2026-12-09, the duel test showed the seat came too late against a shadow surge):
when the gauge is under `ORDER.low[0]` (40, Eaux troubles) and no measure is announced or running, the council meets at
once, outside its yearly turn (`councilSession` → `{ urgent: true, seat }`). The best reputation at `COUNCIL.urgent` (75)
or more, not blacklisted, sits; no deed needed. Same three measures, same notice, length and +10 order; the measure
carries `urgent` and the news, window, toast and notification say « d'urgence ». It does not move the yearly turn
(`council.next`). Once per fall (`council.fall`): any session held under 40 (yearly or emergency, a measure or a pass)
uses it, and it is reset when the gauge is back at its neutral point (at 60 when that point is higher). The yearly turn comes first when both are open; a measure running
when the gauge drops under 40 makes the emergency wait until it ends (and only if the gauge is still under 40).

Picture (owner's ask 2026-12-08, "an assembly of respectable people from the world sea trade"): with scenes on and
☰ → Scènes « Conseil maritime » on (`councilScenesOn`), the window is the `council` scene (`ui/councilscene.js`, redrawn 2026-12-23)
with the same text and buttons under it. Three films. You choose (view `hemicycle`): three curved rows of delegates chat, the old
captain at the lectern raises a hand, everybody falls silent and stares at him; it lasts as long as the player thinks, and the
delegates find something to do (`WAIT`: one checks his watch, one builds a house of cards, one knits a scarf that keeps growing, one
falls asleep, a yawn goes round, a beard grows). They vote (`vote`: the cards' colour): two knocks of the gavel, the cards rise in a
wave, the sleeper wakes up last, two sulk, the sea chart's routes light up, the captain turns round. Another company's measure (view
`table`, the `council` note): the paper is stamped with its emblem in its colour, then slides down the long table into the
captain's hands while its banner unrolls. Its room (`ui/councilwalls.js`; owner, 2026-12-23: « multiple world maps about different
subjects, or portraits of important people that were key to make the sea safe »): on the left wall three maps (winds and cyclones, the
polar ice, the lighthouses at night), on the right four portraits, each with a brass name plate
(`plate`; only the two nearest are readable): Grace Hautecœur, the advisor who sits on the council, nearest and largest (owner,
2026-12-24: « shouldn't there be Grace on those portraits? », « Grace, the advisor »; her real portrait from `ui/portraits.js`, and she
blinks), Grace Darling (the rescue of 1838, with her oar and her lighthouse), Samuel Plimsoll (the load line), John Harrison (the
marine watch). Walls, floor and frames share one vanishing point (300, 130):
hang a new picture with `hang`, never flat. Design rules kept: no national flag, slate-blue stone and brass rather than the offices' velvet
and chandeliers, a world sea chart (`LAND_COARSE`). With the row off, the plain window and the toast.

| Measure | Effect | Where |
|---|---|---|
| Inspections dans tous les ports | worn ships inspected × `COUNCIL.inspect` (2) everywhere, and immobilised for a serious defect too, not only a 🏛 one (owner's pick 2026-12-19) | `inspectK`, `holdSerious` in `sim/incidents.js` |
| Chasse aux trafics (id `patrouilles`, owner's pick 2026-12-09) | customs odds on parcels and dark cargo × `COUNCIL.hunt` (1.5), frozen on cargo taken once the measure is announced; and the embargo stamp is checked in every port outside embargoed countries; a customs bribe loses 15 points of chance (`BRIBE.hunt`) | `cargoCustomsK`, `sanctionRisk` in `sim/shady.js` |
| Charte des cargaisons propres | contracts offered during the measure: useful goods +10 %, oil −10 % (`COUNCIL.charter`) | `charterK` in `makeContract` |

AI seat (`aiMeasure`): Chasse aux trafics against a shadow rival (a virtuous seat as soon as a rival is blacklisted), else the
charter for the virtuous, inspections for the others.

**The council's backing** (« Le conseil vous soutient », owner's pick 2026-12-19, his « super power » for council members,
`MEASURES.soutien` with `self: true`, left out of `MEASURE_IDS`): at the yearly session only (never an emergency one), a
seat whose « La plus respectée » countdown runs (`repHold`) may choose its own backing instead of a measure for the world
(`canBack`). It starts at once, lasts `COUNCIL.backDays` (90) days, and its reputation counts `COUNCIL.backBoost` (5)
points higher for the hold (`councilBacks` in `sim/order.js`, read by `victoryDaily`; never above 100; reaching 100 still
needs the real score). The trade-off: no measure for the world that year, no order lift (`begun: true` from the start),
and no emergency session while it runs. Told to all (news, a note to each player, a ★ line in the important
notifications: info for the backed player, watch for the others). The window shows it as a fourth choice only when it is
open. Computer seats: a reputation brain picks it while its countdown runs (`backed` in `sim/brains/reputation.js`); the
old rivals' `aiMeasure` never does.

**Bought council** (a shadow company's « Conseil acheté », owner's pick 2026-12-19, [11](11-grey-black-trade.md)): for six
months the council rejects every measure; an announced measure that has not begun falls, a session that opens is held
and voted down (it counts as the year's turn or the fall's session), a running measure goes on.

Rule 1: a roll counts a measure only if it was announced before the ship sailed (`councilOn(state, id, departT)`);
screens count it from its announcement.

## Disasters and emergency aid (pro bono)

- `darkDaily`: a hurricane/typhoon/cyclone of force ≥ `CHARITY.stormForce` (11) within half its radius
  of a port, or a random disaster (1/70 per day) in one of `DISASTER_PORTS`, calls `disaster(port)`
  (cooldown 90 days per port). Each of those ports lists the disasters that fit it (no quake or landslide
  in the flat Ho Chi Minh City delta, floods only).
- Tropical storms (`recurve`) lose 1 force per day beyond 35° of latitude, down to 8 (`stepStorm`), so a
  typhoon no longer strikes Vladivostok as a disaster.
- A humanitarian association (`ASSOCIATIONS` in `data/clients.js`, one drawn per call; the shipper on the contract, with its own logo,
  no dot and no late payment since nothing is owed) has already gathered the aid and looks for ships: 2–3 contracts to that port,
  cereals / manufactures / refined, ships ≤ 60 000 dwt, **unpaid** (`pay` 0), urgent, `minRep 0`. The aid waits only in a port that
  **exports that good** (`charityContract`: size ≥ 3, no winter ice, within 4 500 nm; the good is drawn among those such a port exports). Until
  v0.114 the port was drawn at random, whatever it exported. The announcement, the card and the contract all say it is already gathered.
- **An embargo never applies to aid**: `embargo: false` on the contract whatever port it loads or unloads in, so no mark on the ship, no fine,
  no embargo deed step, no warning window. The card and the contract say so when one of the ports is under embargo (`aidEmbargoSign`).
- The call stays open 21–35 days (`CHARITY.days`, one date shared by the whole call; owner's pick 2026-12-04, it was
  6 days, shorter than a typical aid trip of about 12 days, so only a ship already nearby could make it).
  The delivery clock starts when a ship signs: `charity.leg` = trip × 1.15 + 3 days, set as `deadline` at
  `acceptContract`; while the call is open `darkDaily` keeps `deadline` at today + `leg` (what the ship sheet shows),
  and `intel.contractOffers` counts it from the ship's arrival. Old saves: `leg` null, fixed date as before.
  **Grace announces it** when one of your ships can serve it (`graceAid`, `aidWay` in `sim/specialty.js`; owner's ask 2026-12-31), in the
  talking box, whoever your advisor is: the cause, where the aid waits, which ship gets there first and in how many days; « Montrez-moi »
  opens that call's card. Her three endings take turns, one per call (`company.aidWord`: the last call announced and its ending; asked again for the
  same call, the same ending). No ship can go, a second call, or the guided first game: the ordinary message instead.
  Announced in news and as opportunity cards; the card lists only ships that can sign before the call closes
  (« Aucun navire à temps » when some could carry it but none gets there in time). No new disaster while the
  open-opportunity cap is reached (`oppsFull`, [06](06-trade-tenders-finance.md)); an open call takes one of its
  slots for its 3 to 5 weeks.
- Pay: none, the voyage is at the company's cost (`charity.cost` keeps its estimate, for the deed). The holder of the deed « Main tendue » still
  gets the whole cost back (`aidRefund` in `sim/perks.js`, × `PERKS.aidPay`, fixed at signing, owner's pick 2026-12-20,
  [15](15-victories-honours.md)). Until v0.114 every call paid 45 % of that cost: in an older save, an aid nobody has signed becomes unpaid, an
  aid already signed keeps its price (`fillDefaults`).
- On-time delivery: virtue +6 (`CHARITY.rep`), "Main tendue" deed counter, good press. Late: no virtue.
  A call served in full (every one of its contracts delivered on time by the same company; `n` on the call in
  `state.aidCalls`, 0 for calls from before 0.051) counts each of its deliveries `HONOURS.aidFull` (2) times for
  « Main tendue » (`charityDelivered` returns how many, the delivery note says so; owner's pick 2026-12-19, rather than
  fewer aids: the deed came last, around year 5, from random calls). The reputation brain values the delivery that
  would finish a call twice as much (`aidCompletes`).
  Per goods type within one call, a company's first delivery gets the full +6, each later one 0.4 times the previous
  (`aidVirtue`, counted in `state.aidCalls`, see [13](13-reputation.md)); the card, the contract and the delivery note
  show the value for the next delivery.
- **Young corals for a grey reef** (the association « Les Jardiniers du corail », owner's picks 2026-12-23, [09](09-sea-risks.md)): the
  same kind of unpaid contract (manufactured goods, `charity.reef`; the corals load in any port in range), one at a time, open until replanting is no longer useful. It counts for « Main
  tendue » and for the order of the seas like any aid on time, never as a call served in full, and has no aid card: the reef's own
  card shows it. Its call (`relief` in `state.aidCalls`) stays apart from the city's, even opened the same day (`aidCall`).
- AI: only the virtuous leaning values aid (its next delivery's virtue × 300 k$ in its scoring).

- **What follows** (owner's pick 2026-12-22, [06](06-trade-tenders-finance.md) « Follow-ups »): one aid on time and the city rebuilds, with an
  offer for that company; no ship at all and the call comes back once (`openAid` with `fits`, `charity.step`), then pirates settle around the
  port ([09](09-sea-risks.md)). The aid that drives them away (`openRelief`, `charity.relief`) has no card, takes no opportunity slot, gives
  its full virtue and counts once for « Main tendue ».

## Aftermath news

See [11](11-grey-black-trade.md): days after a parcel or dark cargo is delivered, news may report
what it caused in that city.

## Consistency rules (keep the world believable)

Lessons from the five-persona playtest (2026-11-28). Check them when adding an event, a disaster, a text,
a warning or an opportunity card:

1. **The screen reads the simulation.** A risk, price or rule shown to the player comes from the same function
   the simulation uses (e.g. `jobFor` in `dark.js` for a job on a gang's board), never from a copy of its constants
   and conditions. A home-port perk added to the simulation but not to the window made the game threaten a
   seizure that could not happen (rule 1).
2. **Events remember.** A new world event declares its opposites in `EVENT_MEMORY.against`. A text promises
   only what the simulation keeps ("for a long time" is fine for overcapacity: the cycle's half-life is ~9 months).
3. **Places fit.** A disaster belongs to its place (`DISASTER_PORTS` lists each port's own); tropical storms
   weaken outside the tropics; no aftermath news at isolated terminals with no town (`NO_TOWN` in `dark.js`:
   Sabetta, Prudhoe Bay, Nome, Churchill, Ras Laffan, Ras Tanura). Ship names follow the owner's language (or the
   broker's port for a listing), and AI companies left with a default name are named after their home city
   (`data/names.js`).
4. **Actors stay in character.** Who may do what is filtered where the actor is picked: image-minded shippers
   never touch sanctioned ports (`makeContract`). Each shady port has one invented gang, always the same
   (`GANGS` and `gangName` in `data/sanctions.js`), named in offers, grudges, seizures, dubious lots and the news.
   Marseille's is « Hauts l'un pique » (owner's name, kept as is in English).
5. **Every story ends.** Anything that holds a ship, a port or a market (hijack, seizure, strike, canal closure,
   crisis) announces its end in the news; a story event without one declares `after`. A tender that has a reason
   ends with the city's thanks.
6. **Alerts only when you can act.** A sound or toast for an opportunity only when one of your ships can use it
   (`tenderServable`, `lotServable`); the rest goes to the news or quietly to the opportunities column. Golden deals
   are never announced: found at the port (coin sound and blink on first sight, only on a ship for which the deal is
   golden: it can take it and the deal beats its other contracts there, doc [05](05-contracts-clients-payments.md)).
7. **Say what it means.** An event that moves a price says in `you` whether it is good or bad for the player, and a
   shortage it describes shows up as tenders (with the event's reason), not just a price.

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Order of the seas (owner's pick 2026-12-08, "shadow companies should reach a level where some dark jobs actually
  could impact other players… players succeeding at reputation should have another impact on the game"; `sim/order.js`,
  mechanics doc 10): one world gauge 0 (Sans loi) to 100 (Sous contrôle), five named stages, at rest at 60 = the rules as they were. Dark jobs,
  parcels (weighted by how many the company chained in 12 months, owner's pick 2026-12-09: a neutral player's odd job barely
  shows), misdeeds and blacklist months wear it down; aid, denunciations, deeds and months at reputation 90 build it up;
  it drifts back toward its neutral point by 1 point each month (60 at first; owner's pick 2026-12-29, « The world remembers », over leaving it at
  60, on his question « making some major actions could move the neutral point rather than just impacting the compass value »: both are moved, because moving only the
  neutral point would have taken the immediate effect away from good deeds and the council; a harder pull-back below 60 was measured and removed, owner's pick
  2026-12-09: it made the line at 10 a wall). Six rules slide with it for everyone (embargo-mark fine odds, customs finds,
  worn-ship inspections, pirates (lawless side only; new pirate zones wake under 40 and 25), insurance, premium contracts). Rule 1: what is rolled on the way uses the order of the
  departure day, what is taken on board keeps the day it was taken, standing orders never take odds higher than the day
  they were given. On screen (owner's picks 2026-12-24, the card's third look): « Order of the sea needs a deeper rework, not on the
  rules but on the aspect »; « I really think that the compass, being able to be named "moral compass" on top of it, makes more sense. But
  there's a need to rework it's display. [...] i actually dont know what value is each bar on it »; « I think the best is actually your first
  version, that needs to be combined/refined with the number 2 » (the turning compass, with the real points of the second display). So: real
  points and figures on the scale (the older bar showed none), the name « Moral compass » in every text (« Cap moral » in French, his pick 2026-12-27, was « Boussole morale »). Shown and not picked: a
  painted sea, a half compass, a round compass with the stage in words. Kept from before: just right of the ranking and of its height; a
  compass needle that leans toward the month's heading (2026-12-12, not a round capsule); each move says its cause on the card, never over the map,
  no sound, and the month's trail stays (2026-12-12, « like trust and virtue »); the silver star outlined purple, the gold star outlined white;
  hover = the six rules, hover a star = what lowers or raises it, click = the month's moves and each company's 12-month pull. Its title line
  takes the top ribbon's drums (2026-12-27): « The new news box design needs to be applied to the moral compass boxes too. the value of the
  moral compass could be a white drum. » Since 2026-12-29 that value flips (« the moral compass number with tiles also »), its boxes stay on drums. Since the same day
  the card is small, the whole one opening when pointed at or at a new stage (« maybe it should take less space on the screen »; shown and not picked: small in Équilibre only). Never « mers bien
  tenues » (owner: bad name), and no red (domination) or ⚖ (embargo) for the gauge itself. The reputation leader's move is the maritime council
  (`sim/council.js`): reputation 90 with three deeds, one measure a year for six months announced 30 days ahead
  (inspections everywhere, « chasse aux trafics », clean cargo charter), +10 order; a player may pass (rule 2). Below 40
  it meets in emergency session (owner's pick 2026-12-09, so the reputation player can answer a shadow surge): the best
  reputation at 75 or more, no deed needed, picks one more measure, once per fall (the gauge must get back to its neutral point, 60 at most).
  The shadow leader's big job belongs to the shadow-trade thread. Not measured.
- Special jobs (owner's ask 2026-12-22: « what could we do with the current order of the sea gauge, without disrupting the
  win condition of shadow? I would really like to see being usefull »; his pick on the card « Open special jobs », over better
  timing of ship prices and spying): « Below Balance: danger convoys, +50% pay, 1 in 3 risk of pirates. Above it: State
  cargoes, +30% pay, sure inspection. In Balance: nothing. » Rule kept from it: a new use of the gauge may only read it, never move
  it. Frequencies told to him the same day, open to change. A pay bonus on every pirate route was left out: 55 % of a first day's
  contracts cross pirate water, for an expected loss of 1.5–3 % of the pay. Not measured.
- Respected companies lift the compass (owner, 2026-12-25, after 12 expert games won 5 times by the shadow fleet, 4 by the legend, once by
  respect): « The goal is not really to numb the shadow mechanic, but rather to let respect players to wheight more on the game (even
  players not focusing on respect victory). I would rather make the compass more more towards order than making the shadow swing
  less. » So `ORDER.lift` helps under 60 and a dark job keeps its −1.5 (−1.25 was refused). It stops at 60: without a shadow player the
  gauge already sat at 87 to 100 by year six to eight. The numbers (0 at 50, 1 at 100) are mine, told to him; pick « All five ».
- Pirates against the navy (owner, 2026-12-27 18:28 UTC: « Could the job be... helping pirates? »; « We could also do the opposite of Shadow :
  require an order score to trigger the win Emergency calls, and law enforcement calls could be interesting. you could play a support role as a
  moving goods company for a big scale operation that move heavily the compass »; 2026-12-28 02:06 UTC: « ok for pirates help or fight we both agree.
  the numbers look ok »): both sides weigh the same, 8 points. Since 2027-01-01 Respect asks for two operations, not for a compass value ([15](15-victories-honours.md)).
- Drought beyond grain (owner, 2026-12-29: « drought only affects cereals? not meat, or coffee? », then « Does it make sense that these 2 products
  move too? »; picked « Yes, coffee and meat too »): grain moves most, coffee next, fruit and meat least, because in real life meat first gets
  cheaper (herds sold early), then dearer; the game sells fruit and meat as one good. Not measured.
- Emergency aid (owner's pick 2026-12-30; he had asked « why cannot i buy aid from anywhere else? What is the logic behind this? », was shown aid bought
  anywhere and sold in the city, and kept the first design): « I think your initial design is better, and it should be explained. First aid associations
  already prepared this help, and it's ready to be shipped. Make it a real contract that doesnt pay with a company that is literally a humanitarian
  association. However, humanitarian aid, if it comes from embargoed cities, shouldnt count as embargo contract. » Corals for a reef follow the
  same rule (unpaid), so that all associations work alike.
- Unstable prices (owner, 2026-12-31 13:31 UTC: « some events should increase the volatility of some products, instead of moving it up or down »;
  13:57 UTC: « I'm talking especially about the goods that right now are most of the time unaffected by anything »; 14:08 UTC: « i can see
  volatility coming from trade wars, from unpredictable winter (rather than freezing, that would only make demand explode) but forest fires...
  it would only pump it up, no? »; 14:10 UTC: « more than that one scene for each traded good war »): one trade war per good family, each with
  its own film, and an uncertain winter; no forest fires and no freezing winter, which would only push prices up. Not balance-tested.
  The films: his beavers in the timber one (14:21 UTC: « that become angry when we tell them to cut not cut cut again? », then 14:33 UTC: « could the beavers start
  pursuing the captain? »), his street horns in the car one (14:36 UTC) and his polar bear in the
  winter one (14:23 UTC: « switching on a button that is making the captain freezeing then sweating then freezing etc »).
