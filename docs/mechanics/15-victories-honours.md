# 15 · Levels, honours, victories

Files: `data/offices.js` (`OFFICE_TIERS`), `sim/victory.js` (`VICTORY`, `victoryProgress`,
`levelsDaily`, `victoryDaily`), `sim/honours.js` (`HONOURS`, `DEEDS`, `RECORDS`, `EVIL`, hooks),
`sim/perks.js` (`PERKS`: the advantage each honour gives, one function per rule),
UI: `ui/victory.js`, office art `ui/officepx.js` (pixel room behind the Office panel, `ui/officeroom.js`; `ui/officescene.js` paints the same room in the award and level-up scenes), trophies `ui/trophyart.js`,
scenes `ui/scenes-honours.js` (records, misdeeds) and `ui/scenes-office.js` (new level, blacklist).
Advisors: `sim/advisors.js` (`ADVISE`, `advisorsDaily`, `chooseAdvisor`, `advisorRoute`), UI `ui/advisors.js` (portraits `ui/advisorcast.js`);
the course judge they read: `sim/course.js` (`COURSE`, `standOn`).

## Office levels (company maturity)

| Level | Net worth | Name |
|---|---|---|
| 1 | 0 | Le cagibi du quai |
| 2 | 15 M$ | Le bureau sur le port |
| 3 | 35 M$ | Le siège de la compagnie |
| 4 | 100 M$ | L'étage de direction |
| 5 | 300 M$ | La tour de verre |

Sticky (`company.level` never goes down). Gates: takeovers (they open at level 5, [14](14-rivalry-takeovers.md)), reputation victory (level 3 since v0.037, owner's pick 2026-12-10; level 4 before), prospecting
(+0.04 per level). A blacklisted company's office turns ostentatious (`paintOffice` option `shadow`).
A new level plays the elevator scene (`office` in `ui/scenes-office.js`, owner's pick 2026-11-30): the old room slides
down, one floor slab per level gained (and the rooms in between), the new room settles in from above, a brass floor dial
lights the new level, confetti. The office turning ostentatious on the blacklist plays the departure-board scene
(`blacklist`): the room flips tile by tile into its blacklisted version. Brass as on the Office panel's level plate,
no reputation gold, digits only. Details and sound files in [01](01-architecture.md).
In the Office panel's room, records stand in the trophy case (eight spots for nine records: each record keeps its own
spot, a record without one, « Tout l'avenir à bord », takes the first free spot, `slotsOf` in `ui/officepx.js`; owner's
pick 2026-12-20, « nobody needs 9 places. No game goes above 5 trophies in the case »). The two records that count as two
(« Toutes les escales », « Tout l'avenir à bord ») stand 1.3 times taller in their spot (`DOUBLE_SIZE`, owner's pick 2026-12-20);
the new record's trophy is a glass dome over the eight goods of the future, drawn as on their market tiles, and the city key
of « L'ami des villes » leans in its cup so its bit shows (`ui/trophyart.js`). Misdeeds stand on a dark side table and, in the wide room,
deeds lie as small medals in a sloped vitrine, each case with its plaque; hovering any of them shows it large with its
name and line (`ui/officepx.js` `spots` and `plates`, `ui/officeroom.js`). A company under watch of its shareholders' pact
([12](12-finance-bank.md)) has the board's auditor standing beside its desk, the only person ever drawn in the room
(`watch`, never in front of an honour: `WATCH_X` per level, narrow and wide).

## Deeds (badges, everyone can earn all 9)

Each of the first five raises both reputation caps by 1 (95 → 100) and both scores by 1, and the trust target by
`TRUST.deed` 3 points (doc 13, bonuses: the reputation path leads with deeds; owner's pick 2026-12-07).

**Moral credit** (owner's pick 2026-12-10, to buff the most respected): each deed held forgives `MORAL.perDeed` (1)
late or damaged contract delivery per `MORAL.days` (365) rolling days (`moralCredit`, `useMoralCredit` in
`sim/honours.js`, dates in `hon.forgiven`). At delivery (`deliverContract` in `game.js`) the shipper's penalty and the
damage cut on pay stay, but neither trust loss (« retards », « cargaisons avariées ») happens, so no slip is counted
for reliability either. Everything else a late delivery does stays (the « Réglé comme une horloge » streak, the
« Sans tache » clock, the shipper's loyalty). All companies, AIs included. A human gets a note naming the ship and
what is left; the Hauts faits tab shows the credit left. A deed lost (« Le Juste ») takes its credit with it.

| id | Name | Condition (`HONOURS`) |
|---|---|---|
| aide | Main tendue | 10 aid deliveries on time; a call served in full counts each of its deliveries `HONOURS.aidFull` (2) times ([10](10-world-events.md)) |
| sanstache | Sans tache | 12 months (`cleanDays` 360) without stain (any customs fine counts, rewritten papers found at a sale and a parcel found at sea too since 2026-12-22, owner: « yes, count it »), at office level 3 or more (`cleanLevel` 2). The card's bar is the lower of months / 12 and level / 3. Owner's pick 2026-12-20 (« 12 months without any delivery incident, Level 3 required (we drop all the other requirements) »); 540 days, ≥ 12 ships and ≥ 150 deliveries before |
| fideles | Partenaires fidèles | 10 shippers at loyalty 10 at once (`loyal`; owner's pick 2026-12-20, 14 before). The hover says how loyalty moves (`clients.js`: +1 on time, −1 late, −2 damaged, −1 a month after 2 months without a delivery, 0 when reported, abandoned or poached) |
| alerte | Lanceur d'alerte | 14 shippers denounced |
| mainspropres | Le Juste | 2 years without embargo trade, discreet parcel, dark job or dirty trick (`handsYears`). The only deed that can be **lost** (owner's pick 2026-12-09): the first such act takes it away with `justLoss` 15 virtue, its cap point, trust bonus and bank advantage (`onDirty`), and it comes back after 2 clean years; the order of the seas moves only the first time (`deedsEver`). Every screen that leads to such an act warns first (`justWarn` in `ui/risk.js`: dark job, parcel, campaign on a rival not blacklisted, embargo trade, even on a ship already marked) |
| ecole | École de la mer | 10 ships with fully trained crews (`school`; 6 points since the 6th XP step; owner's pick 2026-12-20, « this one just comes for free provided you don't sell all the time »; 12 before, 16 before the large-fleet costs, [12](12-finance-bank.md)) |
| merspropres | Mers propres | 2 years without carrying polluting cargo, ≥ 100 deliveries (`seasYears`; owner's pick 2026-12-10, 3 before, 4 before 2026-12-09) |
| pavois | Grand pavois | Win the Pavillon d'honneur at the Salon naval parade `HONOURS.pavois` (4) times (`hon.showWins`; owner's pick 2026-12-19, section below) |
| pirates | Corsaire | 7 pirate attacks repelled (`repelled`; owner's pick 2026-12-20, « 7 it is », 12 before: in the 8 leaders' games of 2026-12-20 a company repelled 0.41–0.45 attacks a year, so 12 took about 27 years). An attack on a danger convoy ([10](10-world-events.md)) does not count: the deed lifts the gauge that opens them |

### The Salon naval parade (`sim/boatshow.js`, `ui/boatshow.js`; owner's picks 2026-12-19)

Once a year, inside the January Salon naval ([07](07-ships-crew-equipment.md)). `boatShowDaily` runs each day just
before `techShow`.

- **Announced** 60 to 15 days before 1 January (`SHOW.notice`, `minNotice`; first show 1 January 2028) in one of six big
  ports of image-minded countries (`SHOW.ports`: Rotterdam, Hambourg, Le Havre, Singapour, Yokohama, Vancouver), drawn
  per year (`rand01(seed, 'salon', year)`), never the same port twice in a row. News (opportunities topic), a note for
  each human (toast with « Inscrire »), a card in the opportunity column (`kind: 'show'`, outside the open cap), and in
  the important notifications an info line for your entries plus a watch line for each entered ship that cannot make it.
- **Reminder a month before** (`SHOW.remind`, 30 days; `remindShow`, once per show: `boatShow.told`, already set when
  the show is announced less than a month ahead): the card comes back in the opportunity column even if you closed it,
  arriving with the FLASH and the opportunity sound, and a toast says « Salon naval à … dans 30 jours » with your number
  of entries (« Voir ») or « aucun navire inscrit » (« Inscrire »). Same `boatshow` note with `remind: true`.
- **Up to `SHOW.max` (3) ships per company.** A ship parades if it is at the quay in the show port (not seized or
  hijacked) at the first daily step of 1 January, so « à quai avant le 1er janvier »; it is free to leave after. Missing
  it costs nothing (rule 1). `enterShow` / `leaveShow`; `canEnter` refuses a laid-up or held ship, one too big for the
  port, or a fourth ship.
- **The jury's anchors**, 0 to 5 (`showAnchors`; anchors, not the gold star, which is reputation; silver anchors drawn by
  `tools/icons/salon.mjs` in `web/img/salon/`). Looks come from the hull and deck of the defects logbook only (engines
  cannot be seen from the quay): 3 with none, 2 with one or two minor, 1 with three or more; **refused** with a serious
  hull or deck defect or « Coque rouillée à vue ». Then under `TECH_TRUST.recentYears` (8) years +1, `SHOW.oldYears`
  (20) years or more −1, electric +1. An old ship tops at 2, a recent pristine one makes 4, a recent electric one 5.
- **Virtue**: `SHOW.perAnchor` (0.5) per anchor, at most `SHOW.virtueMax` (2) per ship, flat (`changeVirtue`, source
  « salon naval »).
- **Pavillon d'honneur**: the company with the most anchors in total gets `SHOW.prize` (+2) virtue and the front page;
  a tie shares it. It also gets a « Pavillon d'honneur » line of `SHOW.trust` (+3) on its trust target for the year of
  the show, until the next one replaces it (`showTrustBonus`, read by `trustTargetBonuses` in `sim/trust.js`; shown in
  the Guide and the quarterly report like the other lines, [13](13-reputation.md)); trust then climbs toward it with
  on-time deliveries. Shown before entering (entry window, card), at the ceremony and in the results. Each win adds
  one to `hon.showWins`, which feeds the deed.
- **Coup de cœur du jury**: one ship among those that parade (refused ones excluded) gets one anchor more (it counts in
  the total) and `SHOW.fav.virtue` (+0.5) above the per-ship cap. A weighted draw (`rand01(seed, 'coeur', year)`):
  `luck` 1 for every ship, plus `seasonedW` 1 for a crew with `seasoned` (3) experience points or more, `careW` 1 per
  Entretien rank, `homeW` 2 when the company's home port flies the show port's flag. The reasons are never shown before
  (only ever a bonus, so rule 1 holds); the results name them.
- At most 8.5 virtue a year for one company (3 × 2 + 2 + 0.5).
- **No score before the day** (owner's pick 2026-12-19: « no anchors preview. It's the exception in this game. You
  don't know what to expect, because it's a contest », « but we make it clear that the best looking ships win »). The
  rules shown stay vague (the best-looking ships win, a well-kept ship shines); the formula above is never shown.
- **Screens**: the entry window (`boatShowDialog`) shows each ship's visible hull and deck defects, a certain refusal
  (« Le jury le refusera », rule 4: no trip for nothing), an overhaul at the show port's yard when it would make the ship
  look better (`afterRepair`: price and days only), when it can be there (`reachT`) and the Inscrire button; the deed
  strip under it. No anchors, no virtue per ship. Results
  (`state.boatShowLast`) open at the top of the Salon naval window of the same year (`boatShowResults` in
  `techShowDialog`): your ships, the favourite and why, the ranking.
- **The ceremony** (`salonCeremony` in `ui/salon.js`; owner's picks 2026-12-19: an animation in the game's UI « in the
  vein of » the opportunity Flash, not the same effect; « close to full screen … it's only once a year »). On 1 January
  of a year whose parade was judged, the `techshow` note opens it instead of the plain Salon naval window (`main.js`).
  Entry « Projecteurs »: the scenes' projector cue, the room darkens, two spotlights sweep, the panel (80 % × 85 % of
  the screen) rises slowly like a launched ship, then red curtains open inside it and vanish. Around it, a velvet
  valance with gold tassels across the top of the screen and three flagpoles on each side raising the host country's
  flag (bigger, nearest the panel) and those of the companies' home ports and the other show ports. Inside, one act
  per curtain: the year's techs (`techShowBody`; no « Voir les navires neufs » button, owner's ask 2026-12-21: it closed the whole gala at its first act; the plain
  window from the Neuf tab's 🏗 button keeps it); the jury's picture and its marks,
  company by company from the lowest total to the highest, anchors popping one by one and, under a ship given 0 or 1,
  what cost it (absent, the defect that got it refused, the number of defects in view, its age when 20 or more; rows
  keep `seen`, `bad`, `age`); the favourite's suspense (a gold glow hops from ship to ship until the player clicks « Ouvrir le pli », owner's ask 2026-12-19: « a button for the jury's favorite to pop … to make his own suspense »), then its gold anchor dropping on its ship, with the reasons; the Pavillon
  d'honneur (winners forward, the others dimmed, your own anchors and virtue); the winners' ships parading along the
  quay, by day under confetti and by night lit with bulbs, one then the other from year to year (`paintParade`, o.year;
  owner's ask 2026-12-19: « so there's 2, it alternates »); « À l'an prochain ! », then it leaves the way it came. « Suivant » during an act shows it
  finished; Passer and Échap close it. Animations off: each act appears at once, no curtains. The two pictures are
  the scenes thread's (`paintJury` 200 × 56, `paintParade` 200 × 112 in `ui/salonart.js`; placeholders until then).
  Music: « Le Grand Pavois », the author's Suno waltz (`TRACKS.salon`, `musique/salon.mp3`): its opening once, then it
  the waltz loops on the beat (`loopEnd` 37.36 s back to `loopTo` 11.26 s, 28 bars) while the panel is open (`playSong(…, { hold: true })`, `holdLoop`); the parade act jumps to the finale (`songFinale`: `finaleAt` 37.36 s, the finale then the crowd cheering, owner's ask 2026-12-19: « play the end … when we can see the boats animation parading »), then silence until the panel leaves (`releaseSong`); no file, no change.
- **The lock sabotage** (« Saboter l'écluse »; built as a fire ship, hence the code names `SHOW.fireship`,
  `sendFireship`, `fireship` in `sim/boatshow.js`; owner's picks 2026-12-19, below; renamed after his pick of the
  scenes thread's « lock gates jammed » picture). A company with ✮`star` (2) in any gang (`fireshipStar`: its best `DARK_FLAGS` star) sees a dark
  block at the bottom of the entry window (`fireBlock` in `ui/boatshow.js`) and can pay `price` (6 M$, booked at once)
  to have the show port's lock jammed; one per show (`fireshipWhy` gives the reason when the button is off). It blocks only the winners'
  parade, the last part of the gala: the jury still rates every ship, names its favourite and the Pavillon d'honneur
  (the win counts for « Grand pavois »), but the winners stay at the quay. Virtue then: the winners keep
  `keep.winners` (0) of their marks' virtue, the others `keep.others` (1), and the Pavillon's +2 is lost (`res.share`,
  `res.lost`); its trust line stays (owner, 2026-12-20: « They do not lose virtue. However, they do not win it either.
  Only the trust gets credited. And the order gauge is affected negatively. »). Shown before paying: that effect, the order of the seas dropping `ORDER.moves.fireship` (8, counted as
  the sender's pull, shadow victory), and the odds of being caught, `caught` (25 %) × the customs slide of the order
  of the seas (`orderK(state, 'customs')`: ×0.5 lawless, ×1.4 controlled; at most 90 %), fixed on the day it is sent.
  Caught → the parade goes on, the sender is named in the news, loses `virtue` (6, source « scandales ») and pays a
  fine of `fine` (half the price, rounded to 10 k$), and the order rises `ORDER.moves.foiled` (3). The other entrants
  are not warned (only the contest's bonus is at stake). `state.boatShow.fireship` {cid, odds, price},
  `state.boatShowLast.fireship` {cid, caught, fine}. In the ceremony the last act shows the winners' ships waiting in the
  lock basin behind a jammed gate (`paintStuck` 200 × 112, o = { port, ships }), no finale in the music, with who lost
  what; a caught one shows a 🧨 line under the parade (the sabotage icon; 🔥 is
  drawn as the gas bottle). A computer company leaning shadow (`ombre`) with `aiCash` (3) × the price in cash sends one
  on exactly `aiDays` (20) days before the show with odds `aiOdds` (½), when another company has ships entered
  (`aiFireship`). The four leaders decide with their brain instead (since v0.054, `sabotage` in `sim/brains/base.js`,
  [16](16-ai.md)). Not balance-tested.
- **Computer rivals** (`aiEntries`, `aiShowMove` in `sim/ai.js`): at the announcement a virtuous company enters up to 3
  ships, the others 1, each worth 2 anchors or more after a repair at the show port's yard, able to be there
  `SHOW.aiLead` (30) days early, the repairs paid from at most `SHOW.aiRepairShare` (20 %) of its cash. Within 30 days
  of the show an entered ship stops taking freight and sails there, has hull and deck repaired if there is time, and
  waits (`aiShowMove`). The four leaders and the expert players pick their own entries (`show` in
  `sim/brains/base.js`, since v0.054: the respect plan pays for up to 3 by the reputation they lift, the others show
  their best-looking ship as it is) and their ships make the same move (`aiShowMove` in the brain's `shipStep`). A check on AI-only seeds (2028 and 2029
  shows; four seeds with the older AI, two with the four leaders): rivals paraded in 11 of 12 shows, winning totals 3
  to 9 (a reputation leader showing three ships).
- State: `state.boatShow` {year, port, t, entries}, `state.boatShowLast` (defaults in `fillDefaults`).
- The office's deed case holds 9 medals (4 + 5, `deedRows` in `ui/officepx.js`).

## Records (trophies, one holder; be first over the bar, then do more than the holder)

| id | Name | Threshold |
|---|---|---|
| armada | L'Armada | 15 ships kept 6 months, all at work at the same time at least twice (`armada`, `armadaDays` 180, `armadaBusy` 2; owner's pick 2026-12-10, the best fleet before; 15 ships owner's pick 2026-12-19, 18 before, 26 before the large-fleet costs) |
| villes | L'ami des villes | 20 city tenders won (`cities`) |
| coup | Le coup de l'année | 20 M$ profit on one voyage (`coup`) |
| ponctuel | Réglé comme une horloge | 320 on-time deliveries in a row |
| glace | Le brise-glace | 30 laden voyages to or from an ice port (`ice`), real voyages only (`solid.ice`, below) |
| produits | Tout ce qui flotte | 15 of 18 goods carried on real voyages (`solid.goods`); numbered since 2026-12-20, up to 18 |
| ports (complete) | Toutes les escales | business done in all 66 ports (`onPortDeal`: contract delivered or signed, cargo bought or sold, parcel picked up or handed over; a mere call no longer counts, owner's pick 2026-12-20). **Counts as two records** (`weight` 2, `recordWeight`, `recordCount`): for the legend victory, the « honneurs » promise of the pact and the image. Complete (`binary`): nobody can do more than 66, so the first to finish keeps it |
| familles | La flotte complète | 7 of 10 ship families at once, among ships kept 3 months (`keptShips`); numbered since 2026-12-20, up to 10 |
| avenir | Tout l'avenir à bord | 6 of the 8 goods of the future (`HONOURS.future`, [07](07-ships-crew-equipment.md)) carried on real voyages; the value is the smallest tonnage among the 6 most carried (`futureValue`), so doing more takes it. **Counts as two records** (`weight` 2). Owner's pick 2026-12-20 |

**Tout l'avenir à bord** (owner's ask 2026-12-20: « the record is basically the one player that transported all the new
goods, and the lowest tonnage accross all new goods is the tonnage value (so the record can be beaten). This record would
also count as 2 »; then « let's say 6 goods of 8. That will allow players to try it sooner, but... it's a tough one, you
need a lot of recent ships »). Each real voyage of a good of the future (`onTripPaid`, contract delivered, hold half
full, paid) adds its tonnes to `hon.solid.future[good]` (the trip keeps its tonnes, `trip.qty`, since 2026-12-20; a
voyage that left before uses its contract's quantity). The value (`futureValue`) is the 6th largest of the 8 tonnages,
0 while fewer than 6 goods were carried; the bar is 1 t, so the first company with 6 goods takes it, then a bigger
smallest tonnage takes it. The goods arrive one every nine months (January 2028 to April 2033) and each needs a ship of
its year or newer (`goodGen`): the first six can all be carried from October 2031 (year 4.75 of a game starting in
2027), with at least four new ships (a bulk-capable or general cargo ship, a heavy-lift or car carrier, an LNG carrier and
a chemical or product tanker, from 2028 to 2031). Under the bar, the gauge counts the goods (`progress`: « 3 / 6
marchandises d'avenir »; held by a rival, it is half the way and « puis plus de N t » follows), and so does
`recordReach` in `sim/closeness.js` (the AI's legend plan and the victory %): goods first, then half for the goods and
half for doing more than the holder. The « Il vous manque » list names each missing good with the ship year it needs.
Old saves start at zero for this record (`fillDefaults`: `hon.solid.future`).

**L'Armada, kept and at work** (owner's pick 2026-12-10: "keep 18 ships for 6 months, and make sure they are all
delivering, loading, unloading or shipping at the same time at least 2 times"; 15 ships since the owner's pick of 2026-12-19:
« with the current rythm of the game, and the ability to most players to finish between 5 to 10 years, nobody will ever
achieve it. Put 15. »): every hour `armadaHour` (called from
`stepHour` in `game.js`) counts each company's ships at work (at sea and neither hijacked nor seized, or in port with
`busyWhat` « chargement » / « déchargement »), keeping the day's maximum in `hon.armada.today`. Each day `armadaDaily`
(from `refreshBest`) keeps, for each fleet size n (slot n − 1), the day the fleet last reached n without dropping below
it (`armada.since`) and the days since then when n ships were all at work at the same hour (`armada.busy`). The proven
fleet is the largest n held `armadaDays` (180) days with at least `armadaBusy` (2) such days; `best.fleet` keeps the
best proven fleet, the record's value. A fleet bought in a day no
longer takes it; a laid-up ship keeps the whole fleet from counting. The Records list shows, for the fleet to beat (the
bar, or one more ship than the holder), the fleet, the months kept and the days all at work (`armadaProgress` in
`ui/victory.js`, `armadaTrack`). Old saves (v0.036 and before) keep the best fleet of ships kept three months
(`best.solidFleet`) and start counting at load.

**What counts (X1)** (owner's pick 2026-12-20, « build X1 and X2 », replacing the paper and solid parts of 2026-12-06):
a record counts only real voyages and kept ships, from the start. A real voyage (`onTripPaid`, called where a trip's
revenue is written: contract delivery, trade sale at destination) is laden (contract, trade or aid), its hold filled to
`HONOURS.solidFill` (50 %) or more (`trip.fill`, set at departure from `shipDwt`) and paid (revenue above the trip's
costs); it adds to `hon.solid`: Le brise-glace counts them to or from an ice port (`solid.ice`), Tout ce qui flotte
marks its good (`solid.goods`). La flotte complète counts the families among ships kept `HONOURS.solidDays` (90) days
(`keptShips`, from `ship.boughtT`). Toutes les escales counts business in a port (`onPortDeal`, which also gives the
« nouveaux ports » trust). L'ami des villes, Le coup de l'année, Réglé comme une horloge and L'Armada are real by nature.
The record's hover and the Records header say what counts (`countTip` in `ui/victory.js`). `hon.iceTrips` (every
laden voyage, paper ones included) is no longer kept.

**One rule to take a record or a misdeed (X2)** (same pick): be first over the bar, then do more than the holder
(`checkRecords`). Each day the holder's value rises with its own count (never falls); any other company over the bar
with more takes it, the best one first. A complete record (`binary`, only Toutes les escales: 66 of 66 ports) cannot be
beaten, so it stays with the first company to finish it; if that company disappears (bankruptcy, buyout), matching it
is enough. The Records list shows « à battre : plus de N », or « pris pour de bon » for a complete record held
(`recordProgress`). Old saves: a record that had a paper part (glace, produits, familles) keeps its solid part as its
value (`fillDefaults` in `sim/migrations.js`), and its `solid` field is dropped.

Lower bars were tried and withdrawn (owner's pick 2026-12-04). On 2026-12-01, after the victory trace in
`docs/balance/reports/2026-12-01-victory-trace/` (legend stalled on its three hard records: best voyage 10–19 M$ against
20, 11–14 goods against 15, 7 families in 3 games of 16), the owner approved 15 M$, 14 goods, 6 families and 12 city
tenders; on that build legend won 5 of 16 AI games. Those values never reached a release. Measured again on v0.025, where
records come sooner, they gave legend 8 wins of 16, and today's bars gave reputation 5, domination 4, shadow 3, legend 2
(`docs/balance/reports/2026-12-04-legend-records-check/`). The bars stay as they are. With 13 goods, legend already won
8 of 16 on the older build (always the builder, three before year 8): do not go that low.

Owner's pick (2026-11-29): records you go after rather than ones that grow with the fleet. Le mois du siècle (tonnes in
30 days), Le géant du fret (total tonnes) and Les loups de mer (crew experience) followed fleet size, so the biggest
fleet took them along with L'Armada. Their replacements, in the same shelf slots:
- **L'ami des villes** (`hon.cities`): when a city tender closes (full or expired, `tradeDaily` in `sim/trade.js`), it
  counts for the company that delivered the most tonnes into it (`tender.by`), if that is at least `cityShare` (25 %) of
  the quantity asked, so token deliveries win nothing. Ties go to the first deliverer.
- **Le coup de l'année** (`hon.bestTrip`): best profit of one laden voyage = the trip's revenue (contract freight after
  penalties, or trading margin: sale minus purchase) minus its voyage costs (`trip.cost`: fuel at the departure price,
  port and canal fees, icebreaker escort out). Dark jobs, emergency aid and anything touching an embargoed country
  (contract origin or destination, trade bought or sold there) don't count: they have their own misdeeds. Leans toward
  big ships (absolute profit), on purpose balanced by the other records.
- **Le brise-glace** (`hon.iceTrips`): laden voyages (contract, trade or aid, no dark job) arriving to or leaving one of
  the four seasonal ports (Churchill, Nome, Sabetta, Prudhoe Bay). Winter home ports get a head start (regional opportunity).
Old saves keep their counters at zero for the new records; a replaced record still in an old save's book no longer
counts (`recordsHeld` reads only today's records).

## Misdeeds (grim proofs, same rules)

couteau « Menace mondiale » (30 dark jobs; named « Le couteau dans le bureau » until 2026-12-20, owner: « its the
description of the misdeed, it shouldnt be its name »), passeur (60 parcels), embargo (300 M$ embargo trade),
marionnettiste (25 hostile moves), ennemi (the highest infamy among blacklisted companies: `value` = rounded
`infamyTotal` while blacklisted, else 0, `min` 1, so doing more takes it; owner's pick 2026-12-20, it was « first
blacklisted », complete, never changing hands; before the blacklist the card's bar shows your infamy against the line), fossoyeur (the most money made to lose by « Frapper ses affaires » in the war room, at least `HONOURS.dealt` 50 M$:
hits actually dealt, a partner's move split half and half, `onDealt` → `hon.dealt`; owner's pick 2026-12-08: the old
rule, 2 rivals bought or ruined, almost never happened and never for a shadow company, which buys nobody. Buyouts and
ruins still count in `hon.eliminated`).

Counters are updated by hooks: `onDelivered`, `onTradeSale`, `onEmbargoTrade`, `onStain`, `onDirty`,
`onAid`, `onTenderWon`, `onVoyageProfit`, `onIceTrip`, `onDenounce`, `onRepelled`, `onSpill`, `onDarkDone`, `onParcel`,
`onHostile`, `onEliminated`;
checked daily in `honoursDaily` (which also applies clean-conduct virtue).

## Honour cards (owner's pick 2026-12-20)

Owner: « they need to be simple to read and understand for human players. having one paragraph explaining it is not
game ready », then « On all of your screens: Name, description, Gauge, Bonus when done ». Every card of the three
honours tabs (`ui/victory.js`) reads, top to bottom:
1. the name;
2. the goal in one line (`text` on each entry of `DEEDS`, `RECORDS`, `EVIL`; `goalLine`). The detail (what counts, how it
   is taken) is on hover (`more`), and a word can carry its own hover (`term`: « port arctique » lists the four ice
   ports);
3. the gauge (`recordProgress`, the deed's `progress`), with the holder at the end of the same line (« · Name », the date
   on hover, or « · libre »); a deed earned shows « Gagné le … »;
4. the advantage (`perkLine`), a few words (`perk`, owner's ask 2026-12-20 « rework the bonus phrasing to make it shorter
   (hoover extra details if needed) »: « Contrats : +3 % », « Crédit : +10 % de la flotte »); the full sentence is on
   hover (`perkMore`), also in the office room's pop-up and on the Salon naval screen. Notes still quote `perk`.
Headers are one line (deeds: « Plusieurs joueurs peuvent les avoir. Les obtenir augmente votre réputation maximum. »;
records and misdeeds: « Un seul détenteur : faites plus que lui pour le lui prendre. »), the full rule on hover, then the
image line in money (below). The victory guide that repeated all of it (`ui/codex.js`) was removed (owner's pick 2026-12-22): the medal pages say it once.

## Image: honours as company value (owner's pick 2026-12-09)

Each honour held (deed, record, misdeed) adds to the company's net worth `IMAGE.k` 2 % × n² of its assets, capped at
`IMAGE.cap` 50 % (`imageShare`, [12](12-finance-bank.md)): the first counts little, three already +18 %. « Toutes les
escales » and « Tout l'avenir à bord » count as two (`recordCount` in `honoursHeld`). The three honours tabs say it in money under their header
(`imageLine` in `ui/victory.js`: « Vos 3 distinctions : +X (proportionnel à votre valeur) », the rule on hover; owner's
pick 2026-12-20, « just display how much it is »). It makes a
company harder and dearer to buy, but never blocks a buyout, never counts for
the bank or the office level.

## Advantages of the honours (`sim/perks.js`, owner's pick 2026-12-08)

Owner's words: "records, deeds and misdeeds should give some kind of rewards or capacity, to reward players for
reaching them". One rule to learn: **every honour gives its holder one advantage in its own field**, written on the
honour before it is earned (`perk` text on each entry of `DEEDS`, `RECORDS`, `EVIL`; « Avantage : … » line on the
cards of the victory tabs, the guide and the office hover card: `perkLine` in `ui/victory.js`).

- A deed is kept for good, and so is its advantage.
- A record or a misdeed has one holder: the advantage leaves with it. The award note (and so the award scene) names
  the advantage, the loser's note says which one is lost, and the news says it changes hands.
- **What is already signed stays as signed** (rule 1: no risk changes on the way): a contract's pay and payment
  outcome, a parcel's or dark job's pay and discretion step, the length of an embargo mark, a war room move's leak odds and
  step, a yard's delivery date. Costs read at the moment they are paid (port fees, large-fleet costs, insurance,
  interest, the shadow bank's credit) follow the holder of the day; the polar pass is fixed on the voyage at departure.
- `sim/perks.js` imports nothing from the simulation: `hasDeed`, `holdsRecord`, `holdsEvil` and one factor function per
  advantage, called where each rule is computed, so the screen and the roll agree, for the player and for rivals.

| Honour | Advantage | Constant (`PERKS`) | Where it applies |
|---|---|---|---|
| Main tendue | Aid paid at full price (the voyage's whole cost instead of the call's share `CHARITY.payShare`, kept on the contract as `charity.share`; owner's pick 2026-12-20, « keep both perks »), and no port fees in the cities helped (aid delivered on time there, kept in `hon.aidPorts`) | `aidPay` 1 | `aidK` in `contractK`, fixed at signing (tag « ❤️ prix plein » on the contract, `honourPayTag`); `portFeeK` in `eco.shipPortFee(ship, port, state)` |
| Sans tache | The bank lends 10 % more of the fleet, above the pact's ceiling (any lender, the shadow bank included); the bank tab and the pact's ceiling line say it | `credit` 0.1 | `creditBonus` in `creditShare` (`sim/core.js`); owner's pick 2026-12-20 on a card (« i want a real perk »), insurance a quarter cheaper before (worth 12–32 k$ a year at year 3) |
| Partenaires fidèles | Loyal shippers reserve twice as many contracts (the proposal said "one more": built as twice the reservation share) | `reserve` 2 | `reserveK` in `clients.reserveFor` |
| Lanceur d'alerte | The trick a shipper has in store (partial payment, unjustified deduction, late payment) is marked on the contract before signing | — | `foulPlay` / `foulLine`, see [05](05-contracts-clients-payments.md) |
| Le Juste | Bank 2 points cheaper (floor 1 %) | `loan` 0.02 | `loanCut` in `interestRate` |
| École de la mer | A new crew starts with 2 experience points (ship bought or delivered, crew replaced after a seizure) | `crewXp` 2 | `crew.newCrewXp` in `createShip`, `dark.js` |
| Mers propres | Virtue can rise to 110, whatever the number of deeds: above 100 it brings nothing more (every effect of virtue stops at 100), but a virtue loss doesn't touch reputation while virtue stays above trust (a mattress against « Semer le doute » under the table, which aims at virtue). Owner's pick 2026-12-20 (« it allows virtue to reach 110. now she got a mattress, she doesnt need C2 »); before, image-minded shippers paid their top price whatever the virtue | `virtueCap` 110 | `virtueTop` in `core.virtueCap`; the HUD, the company's scores and the reputation page show virtue out of 110 |
| Grand pavois | « Semer le doute » against you costs half the points | `press` 0.5 | `pressK` in `warroom.warForecast` (`points`), fixed at launch |
| Corsaire | Pirates attack half as often | `pirates` 0.5 | `piratesK` in `piracyRisk`, `piracyHour` |
| L'Armada | Two more ships free of large-fleet costs (owner's pick 2026-12-20, one before) | `freeShips` 2 | `core.fleetFree` (daily charge, buyout window, AI ship limit, `ui/fleetcost.js`) |
| L'ami des villes | The share of a sale delivered into a city tender is paid 10 % more (owner's pick 2026-12-20; a one-day lead on tenders before) | `tenderPay` 0.1 | `tenderPayK` in `actions.quoteSale`, see [06](06-trade-tenders-finance.md) |
| Le coup de l'année | Golden deals pay 30 % more (owner's pick 2026-12-20, 10 % before) | `golden` 0.3 | `contractK`, fixed at signing (`acceptContract`) |
| Réglé comme une horloge | Every contract pays 3 % more | `contracts` 0.03 | `contractK`, fixed at signing |
| Le brise-glace | « Maître du Nord »: the holder's ice-class ships use the Northern Sea Route all year, as if there were no ice (owner's pick 2026-12-20, « Your ships with ice hull can navigate through the artic pole as if there was no ice »; free escorts before). Escorts into a frozen port are still paid | — | `polarPass`, `ice.polarFree` in `iceOpen('nsr')` and `nsrUsable`; fixed on the voyage at departure (`voyage.polar`, read in `sailHour`) |
| Tout ce qui flotte | Price trends shown: ▲ ▼ on every trade line of every ship (as Vieux briscards rank 3) and on the selling prices of Markets → Goods (one month ahead) | — | `seesTrends` in `ui/intel.js` (`feelsTrend`, `marketTrendTag`), `trade.marketTrend` |
| Toutes les escales | No more port fees (owner's pick 2026-12-20, 15 % off before) | `portFees` 1 | `portFeeK` |
| La flotte complète | Yards deliver 20 % sooner | `yard` 0.2 | `yardK` in `actions.buildDays`, fixed at the order |
| Tout l'avenir à bord | Contracts of the future pay 20 % more (proposed 2026-12-20, kept by the owner without another pick) | `future` 0.2 | `contractK`, fixed at signing |
| Menace mondiale | Gangs pay 15 % more (parcels and dark jobs; the fine, 3 × the pay, follows) | `gangPay` 0.15 | `shady.gangPay` at the offer (dark job, quay proposal) or at loading (parcel of the pool) |
| Le passeur | Ships one step more discreet at port customs (not sea patrols) | `conceal` 1 | `shady.stepUp`, `cargoSteps`, see [11](11-grey-black-trade.md) |
| Briseur d'embargo | On the blacklist, one ship every 30 days may sail into a port closed to you (owner's pick 2026-12-20, « allows 1 boat per month to go to a port that is excluding you »: the misdeed usually comes with the blacklist, so the old six-month mark did nothing). Voyages only: a contract to a closed port is still refused. The pass is taken at departure (`company.closedPass`, ship log line); the Set sail error gives the next pass date | `passDays` 30 | `closedPassReady`, `closedPassAt` in `actions.planVoyage`, `launch` |
| Le marionnettiste | Under-the-table moves leak half as often | `leak` 0.5 | `leakK` in `warroom.warForecast` (`leak`), rolled at launch |
| Ennemi public numéro un | The shadow bank lends 60 % of your fleet instead of 40 % (owner's pick 2026-12-20) | `SHADOW_BANK` in `sim/core.js` | `fullShadowCredit` in `core.creditShare`, `shadow.shadowCreditFull` for the warnings |
| Le fossoyeur | Every move it makes towards disorder on the order of the seas weighs 30 % more (owner's pick 2026-12-20, « it gives a 30% bonus on the order gauge to all your actions influencing the order gauge towards the disorder »; a dearer parry before) | `disorder` 0.3 | `disorderK` in `order.moveOrder` (negative moves with a company), so it also counts in that company's pull |

A move with a partner averages the two payers' leak factors. An honour pawned in the war room ([14](14-rivalry-takeovers.md),
`company.pawned`) loses its advantage for six months (`hasDeed`, `holdsRecord`, `holdsEvil`) and still counts for victories, image and the council. Nothing here was measured: the advantages wait for
the next full balance check.

## Victories (`VICTORY`)

| id | Name | Win when |
|---|---|---|
| domination | Seul maître à bord | « Racheter ou briser » (owner's pick 2026-12-19/20, replaced « Maître des mers », the seven seas of 2026-12-15 to 2026-12-19): every rival bought, broken or bankrupt (`dominationRivals`: every rival counts, blacklisted ones included since 2026-12-20), the winner at office level 3 (`TAKEOVER.minLevel` 2) or more, which buyouts and claims need anyway. No countdown |
| reputation | La plus respectée | reputation 100 with ≥ 5 deeds and level 3 (`repLevel` 2, owner's pick 2026-12-10: level 4 asked for 100 M$, the sole master's yardstick), then held 180 days at 100: fallen under 100, it has `repHoldGrace` (30) days to get back, or the countdown starts over (`repHold` {since, below}; owner's pick 2026-12-19 replacing the floor of 95: « go back to 100 in a defined limited time if he wants the streak to hold »). The days under 100 still count. The council's backing (« Le conseil vous soutient », [10](10-world-events.md)) counts the seat's reputation `COUNCIL.backBoost` (5) higher for the hold, never above 100; reaching 100 still needs the real score |
| legend | Compagnie légendaire | hold 5 of the 9 records at once (« Toutes les escales » and « Tout l'avenir à bord » count as two, `recordCount`: 11 points in all; the rule texts name both, `doublesNote` in `sim/honours.js`), then keep them 180 days (`legendHoldDays`, clock `legendHold`, restarts the day one is lost) |
| shadow | La flotte fantôme | owner's pick 2026-12-09 (« just waiting for 7 years, that's not real fun »): on the blacklist and « de la famille » (★4, `sim/mafia.js`) with a gang of each embargoed country (IR, VE, RU, KP; Russia from any of its cities; `familyIn`, owner's pick 2026-12-10, it replaced « a dark job per country »), and the order of the seas falls to `shadowOrder` 10, then holds there `shadowHoldDays` 180 days (owner's pick 2026-12-10: « leaves room for players to react, tension »; one world clock `state.shadowHold`, started when the gauge is at 10 or less with an eligible company, everyone warned, restarts when the gauge goes above 10 or nobody is eligible); at the end the winner is the eligible company with the biggest own pull on the gauge over the last `ORDER.pullMonths` 12 months (`pullOf` in `sim/order.js`, `shadowLead`). No ship count. |

- Progress (`victoryProgress`): `parts` are the steps shown on the victory page (domination: « Concurrents éliminés »,
  rivals out / rivals); `frac` (the ring, the 75 / 90 % alerts, every reader) is the road to that victory below (« How
  close to each victory »), capped at 99 % until `won`; `eta` the estimated days to the win. The 75 % and 90 % alerts
  to the others say how many rivals are left and how to stop him (weigh more than 1 / 2.5 of his net worth, keep their
  debt under their credit limit, block his buyouts in the war room).

### Racheter ou briser (`sim/takeover.js`, owner's pick 2026-12-19/20)

The owner, 2026-12-19, after the seas: « I think we need to stop building sole master with holding the seas. it was a
good idea, but it's too complicated to understand, to make AI play around, and it proves to be unbalancable. I want to
revert to trying to build a player that will try to bankrupt or buy other players ». Option B « buy or break » (card),
then « Build b » with the shadow dismantle, then the shareholders' attempts and level 3 (2026-12-20). Not
balance-measured.

- **Two doors** ([14](14-rivalry-takeovers.md)): the buyout (weigh 2.5 times the target, an offer of +20 to +100 %, a
  3 % fee per try, the shareholders' vote a week later) and the claim (a rival in debt beyond its credit limit, filed by
  whoever spent the most against it in a year: 30 days to recover, then handed over without vote or fee for its net
  worth + 20 %, its debts taken on, −10 virtue). A bankruptcy counts too, including a company left with no ship and a
  debt over its limit for 30 days ([12](12-finance-bank.md), owner 2026-12-20: it used to stay in the game and block the win).
- **Attempts from the shareholders** ([12](12-finance-bank.md)): each offer or claim uses a buyout attempt, earned by a
  « rachats » promise kept at the end-of-June meeting (1 / 2 / 3 by tier), in place of that promise's extra ships.
  Owner: « If you want to buy a company, you need to convince your board first, by delivering. »
- **Level 3** for both doors (`TAKEOVER.minLevel` 2, owner 2026-12-20: « We can remove level 5. Level 3 is enough. A
  player that will take buying attempts will sacrifice his growth. »).
- **Blacklisted rivals** count, can be bought or broken, and are dismantled, not absorbed: ships sold to the buyer,
  stamped ships turn pirate and hunt the buyer 120 days ([14](14-rivalry-takeovers.md)).
- **On screen** (one card per company since 2026-12-22): the 🚩 page lists the companies in race order, the ones that are out
  last with how (bought, broken, dismantled, bankrupt); each card carries its race bar (`raceProgress`) and, on a rival, one
  line (`doorOf`, `doorFold` in `ui/rivals.js`; ⛔ on a blacklisted one): « créance » or « offre » with its date, « à briser » in
  navy when you can file a claim on it, « rachetable » in teal when you have the size, « à l'abri » and why otherwise. The line
  opens on the size tiles, the offer, the claim, its image and its pact, and is already open when you can act or a claim or an
  offer is running. The map has no sea tint any
  more (☰ → Affichage lost « Mers sur la carte »; `ui/seamap.js` and `ui/seaheld.js` removed).
- **Warnings** (rule 1, `ui/alerts.js`): a claim on you, your debt over your limit while the top spender could act, your
  debt past 85 % of your limit, your own claim, a pirate hunt; the takeover warnings as before.
- **Old saves**: the seas' state (`seaRulers`, `seaBlock`, `seaN`, `seaFunds`, `seaLevyBlock`, `company.seaPts`,
  `domHold`, `domTold`) is deleted on load and a golden deal kept for a sea holder opens to all (`fillDefaults`); a game
  whose sole master was counting down simply goes on under the new rule.

- The legend clock (`victoryDaily`, owner's pick 2026-12-06): it starts the day a company holds five records
  (`legendHold = { since, told }`) and restarts from zero the day it holds fewer; while an inquiry from the war room is
  open on one of its records (« Contester un record », `legendFrozen`) it waits (or does not start) until the proof is
  done (owner's pick 2026-12-20). « Semer le doute » during the reputation hold makes it wait for 100 (`c.doubt`, no grace
  lost), and a gang star brought down by « Faire tomber un contact » makes the shadow clock wait until it is won back
  (`shadowFrozen`, `c.contactDebt`); the progress texts say « en attente ». rule 1 as for domination: a news item
  and a note to every human when it starts (the others: take one of its records by doing more than it),
  told again on loss, a restart within `VICTORY.retell` (90) days not announced twice (`legendTold`); the important notifications
  keep a line with the victory date while it runs (`ui/alerts.js`). Progress = records held / 5 and days held / 180
  (two parts), so the 75 % and 90 % alerts fire after about 3 and 5 months of holding.
- Every rival counts for sole master, blacklisted or not (since 2026-12-20; before, a clean leader skipped blacklisted
  rivals and won at once when the last clean one crossed the line, `crownedByBlacklist`, removed).
- Computer rivals: only conquerors buy, so they are the ones that walk the steps (a builder that outweighs everyone
  has no first buyout unless its moves ruined a rival). `aiWar` (`sim/warroom.js`) aims a non-leader computer's war room move
  at any rival at 60 % of a victory: a leader one step from its clock is already a target ([14](14-rivalry-takeovers.md)).
- Shadow fleet (five parts): « Sur la liste noire », « De la famille (★4) » (countries at ★4 out of 4), « Ordre des mers »
  (the fall from `ORDER.rest` 60 to 10), « Tenue » (days of the hold out of 180) and « Traction sur 12 mois » (own pull / the strongest pull of another eligible company; 1 when
  ahead). Pull = what a company's own moves took off the gauge (`moveOrder` with its id, monthly buckets in
  `seaOrder.pull`, kept `pullMonths`); honest moves push the gauge up but never lower anyone's pull. The gauge already
  warns everyone at 40 and 25, the victory at 75 % and 90 %. The medal page (`shadowStatus` in `ui/victory.js`) is « la
  route de l'ombre »: your pull against the leader's, jobs left before the list, and one card per gang port (trust
  words, today's jobs, next dates, ✓ once its country is done); the map lights the eight gang ports while it is open
  (`mapPorts` in `victoryPanel`).
- Alerts at 75 % and 90 % to every human (rule 1); domination's say how many months are held and left. Everyone sees
  everyone's progress on the four medal buttons under the side rail (`.vic-rail`, `data-victory`; 🚩 domination,
  🌟 reputation, 🏆 legend, 🗡 shadow; `updateVictoryRail` in `main.js`, once per game day): a progress ring
  (halo at 75 %, breathing at 90 %) and a red dot when a rival reaches 75 % (beating at 90 %). A medal opens
  panel `victory` (`victoryPanel` in `ui/panels.js`), one page per path (owner's pick 2026-12-22): the race on top, then domination →
  the companies (portraits, takeovers and claims; the war room moved to the Office's « QG stratégique » tab, owner's ask
  2026-12-21); reputation → deeds; legend → records; shadow → the shadow road and misdeeds. The three family moves stay one
  🔒 line until the company is blacklisted with ✮4 in the four countries (`shadowReady`).
- Victories can be switched off per game (`settings.victories`); the time limit decides otherwise
  (ranking by net worth). The first victory ends the game (`state.victoryClaimed`, `state.over`).

### After the end: « La une de la partie » (`ui/chronicle.js`, owner's ask 2026-12-20)

The end of a game is unchanged: the end film of the song plays first, then the results (ranking, net worth curve). The
results screen has one more button, « 📰 La une de la partie », next to « 🎬 Revoir le film »: it opens the special
edition of « Le Perroquet bourré » about the player's company (the active one in a hot-seat game). The lead story is its
finish (its victory, first place, its place in words, bought out or bankrupt) over its office; under it, up to four dated
stories (first ship, a ship lost, the day it took the lead for good, its best voyage, a buyout won or fought off), its
deeds, records and misdeeds held with their dates, five figures (tonnes carried, ports served, best on-time streak,
boardings repelled, ships at the end), the final ranking and every company's net worth curve. It reads the company's
chronicle (`company.chron`, written by `chron` in `sim/core.js` at the first ship, a sinking, a new best voyage, a new
office and a buyout offer turned down), its weekly net worth (`history`) and the companies it bought (`absorbed`).
Cosmetic only: no rule reads the chronicle. A game saved before 0.059 starts its chronicle on load; the page then finds
the first ship and the sinkings in the fleet and the last 30 ships gone (`pastShips`), and the best voyage only if it is
still among a ship's last 20 trips.

## Advisors (owner's design 2026-12-07, `sim/advisors.js`, `ui/advisors.js`)

Victory colours (owner's pick 2026-12-07, rail medals `.vic-btn`, medal drawings `vic_*` in `tools/icons/icons.mjs`,
advisors `data-vic`): domination red, reputation white (dark text; the ★ score stays gold), legend blue, shadow purple;
« le plus riche » (no victory, the time limit) green. Each colour has a flat texture and an outline (owner's picks
2026-12-07): domination flag cloth (fine weave, one soft fold), black iron outline; reputation marble, gold outline;
legend waves, greyed verdigris outline (owner's pick 2026-12-21: the lemon yellow « is not pretty », and every ring is a metal; bronze sat too close to the gold and the brown); shadow fleet shadows, silver outline; le plus riche banknote stacks, brown outline. The
textures are SVG tiles in `web/css/vic/`, set with the outline through CSS variables in `style.css` (`[data-vic]`,
`.vic-btn[data-victory]`: `--vic`, `--vic-bg`, `--vic-edge`, `--vic-line`, `--vic-ink`, `--vic-text`); the rail rings and
the advisors' medal rings show the texture as the progress fills (`--vic-rest` for the part to come), outlined. The
medal drawings take the outline as their metal rim and the texture on the enamel (`medal(dark, light, metal, tex)`,
`GOLD`, `VERDIGRIS`, `SILVER`, `IRON`, `TEX`). Flat shapes only (smooth icon style, COLR font: no gradient, no grain).

One guide per way to win, so a new player has a goal instead of just buying ships. **No gameplay bonus**: an
advisor walks the company along « La route » of its path, one small step at a time in the efficient order (owner's ask
2026-12-22: « they need to hold your hand so you do the right things in the right order to be efficient »), says what to
do now and why in 25 words or less, and gives at most one tip a month from the company's own numbers.
Each human company has its own; computer rivals have none. No random draw (seeds unchanged).

| id | Advisor | Path | Look (archetype, no real name, logo or flag) |
|---|---|---|---|
| petruta | Petruța Marinescu « DG » (the default advisor since 2026-12-21; owner's pick 2026-12-15, replaced Prince Zafir « l'Acheteur » on « Seul maître à bord »; « DG » from *Degetul*, the finger that moves the whole harbour; old saves move from `zafir` to `max`, the domination advisor since 2026-12-21, `fillDefaults`) | be the richest at the end, and stop the others winning first (owner's swap 2026-12-21: « Petruta as the general advisor, knowing more of everything ») | harbour master of Constanța (Mer Noire), about 40, Romanian, worked on every continent; portrait (owner's picks 2026-12-15: face drawn from reference photos, light-brown hair loose to the shoulders, red wool coat, black scarf, on the stone quay of her port with a moored hull and a tug far out near the horizon, at the scale of its distance (2026-12-15); `drawPetruta` = `CAST.petruta` in `ui/advisorcast.js`) and rail icon (`ADVISOR_ICONS.petruta`); while she talks the mouth stays shut and the lids drop on each « … » (`MOUTHS.petruta.silence` frames, `quiet` in `ui/advisors.js`) and « Bine » gets the shadow of a smile (`praise`) |
| max | Max Mako « le Requin » (« Le plus riche » and the default advisor until 2026-12-21) | Seul maître à bord (owner's swap 2026-12-21: « the domination game is more about buying and shareholders ») | 80s broker, slicked blond hair, pinstripes, black tie with yellow stripes, brick phone |
| grace | Grace Hautecœur « la Grande Dame du Conseil » (member of the maritime council, owner's pick 2026-12-09) | La plus respectée | elegant speaker in the maritime council chamber, the council's world chart behind her (owner's pick B « la grande carte », no seal, no window, empty benches) |
| leo | Leo Kwan « le Blouson » | Compagnie légendaire | keynote CEO, black leather jacket, record chart and gold cup |
| viktor | Viktor Grom « l'Iceberg » | La flotte fantôme | cold heavyweight, blond flat-top, commando plate carrier (no uniform, no insignia) |

- **When:** Petruța, the default advisor since 2026-12-21, presents the guided first game from the first minute
  ([18](18-first-game.md): her portrait on every card, `guideFace`; once a victory is picked its advisor speaks). There, only
  her current stage and her monthly tip are said before the choice (`early`), and the choice comes after `VICTORY_DAYS`
  (mid-July of the first year) in plain words (`pathPlain`, « Que voulez-vous devenir ? », owner's pick 2026-12-22). In any
  other game: after the first contract is cashed in (no payment left waiting, or 3 deliveries),
  the « Quelle victoire visez-vous ? » window opens (`pickAdvisor`), same without the tour. Victory first (owner's
  pick 2026-12-07, so players see that each advisor leads to one path): each card, outlined, opens on a textured band in the path colour
  with the victory's medal (the rail disc, `medal`), its name and its rule in one line (`pathRule`, numbers from
  `VICTORY`), then « Votre guide » with the portrait, name, nickname and quote (italic serif like the game's other
  quotes); under the band, « Premier pas : » and the goal of the stage the company would start at with that advisor
  (below); buttons « Viser cette victoire », « Garder ce cap » on the current one (raised). Closing it keeps Petruța. One
  box follows, the stage where the company starts (the separate greeting is gone since 2026-12-22). Old saves: the default advisor, a green dot, no window (`fillDefaults`); save format 11 (`STEPS[11]` in
  `sim/migrations.js`) swaps `max` and `petruta`, so a game in progress keeps the victory it aimed at and only the face
  changes (lines already in the log keep the face that said them); a game
  that already had an advisor (v0.030, or the four-stage roads before 0.062: a `route` without a `key`) hears its
  current stage once (`route: null`; stages already done are skipped).
- **Change:** free once per calendar month of the game (`canChange`, `changed`; the first pick does not count); the
  card shows the next date (`nextChange`). Switching starts the new advisor's road at its first stage not done yet
  and skips its lines already earned, silently.
- **Where:** the « Conseil » rail button under Journal (same shape as the other rail buttons, so it doesn't read as a
  fifth victory medal), with the advisor's smooth icon, a small disc of its victory at the face's right (`.rail-goal`,
  clear of the label and of the count badges' corner) and a green dot when it has something new (`unread`). It
  opens panel `advisor` (header icon = the victory, not a second face): portrait (click = hear the last line again),
  « Votre objectif » box with the medal ring, the victory name and progress (« Le plus riche »: rank in the ranking), « Pour
  gagner : » and the full rule (`pathFull`), « La route » (below), this month's tip, « À freiner » on « Le plus riche » (rivals at
  75 % or more of a victory, with how to block each, `BLOCK_HOW`), past advice (folded), and
  « Changer de conseiller ».
- **The talking box** (owner's pick: a talking portrait like old 16-bit flight-school instructors): cream, top
  border in the path colour (not the tour's navy), an « Objectif : <victoire> » pill (textured, outlined) under the name, then the line's
  title (« Étape 2 / 10 · … », a moment's name, « Ce mois-ci ») if any, the portrait animated while the text types (mouth by letter,
  blinks, one gesture each; `timeline`), 80 ms a frame, click = finish then close, closes by itself once read.
  It never pauses the game and waits behind windows and scenes (`blocked`). Owner's pick 2026-12-12 (« pop up on the
  left side, and talk over the opportunities. Not behind the ships »): it pops in on the left, over the opportunities
  column (left edge on the column's, top just under the « Opportunités (n) » button so the count stays readable, never
  down onto the ranking), slides in from the left (`.pop`) with one light strike of the ship's bell (`play('advisor')`
  in `audio.js`: the first strike of `cloche.mp3`, higher; a stand-in until the owner brings the advisor's own sound),
  no new strike when a line follows the previous one within 1.5 s (`POP_QUIET_MS`); full size (portrait 264) up to
  the open panel or the rail, smaller (portrait ×2) when room is short (`place`). Animations off: resting face, no
  slide, the whole text at once. Lines are kept in the advisor's log, not in the public newspaper.
- **« Montrez-moi »** (owner's yes 2026-12-22, « hold your hand »): a small button under the line, and on the current
  stage's card, opens the screen the line talks about. The simulation gives a key (`go` on a stage, a tip, a moment, a War
  room hit; kept in the log so the line heard again has it too), `showMe` in `ui/advisors.js` opens it: `SCREENS` (broker,
  Office pages `results` / `finance` / `pact` / `war`, medal pages `rank` / `deeds` / `records` / `misdeeds` / `gangs` /
  `shadow`), `show` (the ship show's entries, the deeds page while they are closed), `contracts` / `sail` / `parcels` (a
  ship of yours at the quay, empty holds first, in a shady port first for `parcels`; none docked: the next one to arrive),
  or `yard:<ship>`, `load:<ship>`, `ship:<ship>`. It changes nothing in the game. No button on a line that names no screen.
- **Rule 1, no doubling:** the official 75 % / 90 % warnings stay in `victory.js`. A stage finished on a step that
  already has a scene (office level, deed, record, blacklist) gets no victory line: the advisor only explains the next
  stage, after the scene (the box waits behind scenes).

« La route » (owner's pick 2026-12-08, after « 16 cargo ships in the first month reads like a shopping list »; rebuilt
2026-12-22, owner: « they need to be short, and explain how some things work in the game, especially core things on some
victory paths » and « hold your hand so you do the right things in the right order »; `routeOf`, `advisorRoute`): 8 to
11 small steps per advisor. The first ones are the same basics for everyone (`BASICS`, `basicsOf`: on time = trust, laden
both ways, no empty ship place, the June promise; « Le plus riche » adds trading up), said in each voice; then the path's
own mechanics in the order that pays. Each stage (`stage(…)`) has a name, a goal, the spoken line (`say`, 25 words at
most: what to do, then why), « Comment ça marche » (`how`, 40 words at most, neutral: the rule and where it shows), a
progress line, a done test and the screen of « Montrez-moi » (`go`). Never « buy N ships »; no number typed that a knob
holds.

How it moves (`routeDaily`, once a day): a stage done opens the next one not done yet, said the same day. A stage done is
done for good, whoever the advisor is (`advisor.steps`), and one done ahead of its turn is skipped silently. A stage that
waits for luck, a date or growth lets the next one through after `ADVISE.wait` months (`luck` 1, `basic` 3, `grow` 6), never
within `quietDays` (20) of another line nor on the 1st; it keeps « … » on the card (in progress) and is ticked when it
comes. A stage whose moment comes (`cue`: the June meeting, `juneFrom` 1 month ahead, `juneFromGrace` 3; the ship
show's entries open; a shipper has just cheated; half the infamy of the blacklist, `listFrom`; buyout attempts granted) is
said again once per moment, even passed, the furthest one first and one line per moment (Max: « promise buyouts », not
« promise »). `advisor.route = { key, since, t, mark }`: the stage, when it opened, when it was last said, what was
noted at opening (the smallest ship, for « Échanger pour plus gros »); `advisor.cues`: the last moment said per stage. The
last stage is the victory itself. Card: every stage by name, finished ones ticked, the current one open (goal,
explanation, « Montrez-moi », progress in the path colour), passed but unfinished ones « … », later ones numbered.

| Advisor | Stages (what finishes each) |
|---|---|
| Petruța (« Le plus riche ») | 1 À l'heure (`ADVISE.onTime` (3) deliveries on time in a row; the line changes when the last one was late) · 2 Plein à l'aller et au retour (`loadedRun` (3) laden voyages in a row, empty returns of one-way ships left out, `loadedRun()`) · 3 Remplir ses places (as many ships as the shareholders' limit) · 4 La promesse de juin (a first promise signed) · 5 Échanger pour plus gros (the smallest ship noted at opening gone and a bigger one bought since, `tradedUp`, or level 3) · 6 Plus gros, pas plus nombreux (level `growTo` + 1 = 4; past `FLEET.free` ships each one more costs) · 7 Les honneurs valent de l'argent (one deed, record or misdeed held; image `IMAGE`) · 8 Freiner celui qui mène (number one at the deadline; War room moves; no stage 8 alone or with every victory off) |
| Max (« Seul maître à bord ») | 1 to 4 the basics · 5 Grossir jusqu'aux rachats (level `TAKEOVER.minLevel` + 1 = 3) · 6 Promettre des rachats (a « rachats » promise signed or attempts granted: the attempts come at the June meeting AFTER the promise is kept, so he says it a year ahead) · 7 Choisir sa proie (weigh `TAKEOVER.size` times a rival) · 8 L'offre (one rival out; three lines, each with its own screen: level missing, attempts missing, ready with the odds per 10 %) · 9 Racheter ou briser (two out; the claim) · 10 Garder sa porte (all of them; your own debt) |
| Grace | 1 À l'heure · 2 Dénoncer les tricheurs (one shipper denounced; said again the day one cheats) · 3 Plein à l'aller et au retour · 4 Remplir ses places · 5 La promesse de juin (a reputation of `PACT.repHigh` adds a ship place) · 6 Laisser les ☣ (`cleanRun` (3) deliveries in a row without polluting cargo) · 7 Le salon naval (a ship entered) · 8 De plus gros navires (level `VICTORY.repLevel` + 1; crews that learn) · 9 Une année sans tache (the « Sans tache » deed) · 10 Les cinq hauts faits (progress names the closest; « Comment ça marche » holds the council seat) · 11 Tenir 100 (the press office against smears) |
| Leo | 1 Jamais en retard (`onTimeLeo` (5) in a row: that record counts from day one) · 2 Plein à l'aller et au retour · 3 Un nouveau port (`ports` (10) seen) · 4 Remplir ses places · 5 La promesse de juin · 6 Grandir d'abord (level `growTo` + 1) · 7 Le grand voyage (a first record; `HONOURS.coup`) · 8 Un de chaque (a second record; ship families) · 9 Le plus petit écart (`VICTORY.legendRecords` at once) · 10 Les garder (the hold; defend the record with the closest runner-up) |
| Viktor | 1 À l'heure · 2 Les colis (✮2 with a gang: `MAFIA.ladder[1].parcel` (2) parcels out of one city; from a shadow home, that many delivered) · 3 De vieux petits cargos (ship places filled) · 4 La promesse de juin · 5 Les services (✮3) · 6 La première affaire noire (one delivered) · 7 Avant la liste noire (blacklisted; said ahead: twelve dark jobs for four ✮4 pass `BLACKLIST.infamy` before the fourth, so he prepares it) · 8 Les autres pays (✮3 in the four countries) · 9 Les quatrièmes étoiles (✮4 in the four, blacklisted) · 10 Tenir le désordre (the order of the seas at `VICTORY.shadowOrder`) |

Moments (`momentsOf`, spoken once, `again` = re-armed when lost so a restarted clock is announced again), for what the
road does not already say: Petruța (« Le plus riche ») number one in the ranking (« Bine »), `ADVISE.endMonths` (15) months before the end (time-limited
games), a rival at 75 % of a victory and how to block it (once per rival and path, `watch`); Max (« Seul maître à bord ») one rival still standing
(`last`, « Plus qu'un, capitaine »); Grace
reputation 100 (`repHold`), 3 months held, « Le Conseil vous donne sa voix » each time the council waits for the player's measure (`councilWaits`, yearly or emergency; `councilAdvice`: a rival that pulled the order down `ADVISE.pullMin` (1) point or more in 12 months → « Chasse aux trafics »; else the rival closest to a victory with a third of its fleet under the inspection threshold → « Inspections dans tous les ports »; else half the player's laden voyages of the last 6 months in useful goods, `ADVISE.charterShare` → « Charte des cargaisons propres »; else the three in one line; the player still picks); Leo the 6-month hold starts (`legendHold`), 3 months held, a record lost
and how to take it back (`recs`); Viktor « Sur la liste » `ADVISE.listedDays` (7) days after the blacklist scene (an informant can point customs at your dark cargo, moves under the table against a blacklisted company never leak: discreet small old cargo ships, and the war room's « Sûreté »), once when another eligible shadow company pulls harder than you (« Un autre tire plus fort »), and « Le gros coup » once per big job when the
next one is ready (`bigReady` in `sim/bigjob.js`, `bigSaid` = the `bigNext` already announced; [11](11-grey-black-trade.md)).

Hit by a War room move (owner's yes 2026-12-22, `warHits`, `hitLine`): the day a rival's move lands on the company, its
advisor says in its voice (`VOICE.hit`) what the move stops and the fastest answer, title « QG stratégique », « Montrez-moi »
on the screen of the answer (`HIT_GO`); the alert banner says who and how much. Once per move (`advisor.hit`, the last
move's number), nothing when a defence stopped it.

Voices (owner's picks 2026-12-07): every line an advisor says is written in its voice; the facts and where to click
stay in each line, progress counts stay plain. Max a pushy broker (« capitaine », money), Petruța few words and silences written « … », rarely
positive, measured, always fair (« Bine » is her biggest praise, kept for great moments: number one in the ranking since the swap of 2026-12-21, the
last rival standing before; owner's pick 2026-12-15), Grace always positive (« bravo », « ça se corrige »), Leo always
talks about himself (« Moi, j'avais… », bragging), Viktor cold, almost never nice, mocking. The three shared tips
have one line per advisor (`VOICE`; no empty-voyage line for Viktor). Every tip opens with what to do, then why
(owner's ask 2026-12-08: « instead of telling you what not to do, tell you what to do »), in 25 to 30 words, on one
subject. Numbers written as words in a few of Viktor's lines (« deux services et un colis », « trois affaires »,
« quatre pays ») follow `MAFIA.ladder` and `DARK_FLAGS` (`sim/mafia.js`), and his stage goals name the four embargoed
countries: rewrite them if those change.

Monthly tip (on the 1st, from the end of the first month, `ADVISE.tipFrom` (1, was 3 before the tips said what to do),
only when a check fires, most useful first, never the same one two months in a row, and none when the advisor spoke in
the last `ADVISE.quietDays` (20) days (`spokeLately`), except Max's debt and claim (`now`); each says what to do and why,
with « Montrez-moi »): first Max's debt or claim, or Viktor's parcel waiting beside a docked ship (`soon`); then why trust or virtue fell (owner's rule 2026-12-13, « not saying "improve your virtue" but rather telling them why it's going down and how it can go up »; never from Viktor): it reads last month's causes (`company.standingLast`, the same log as the Office's standing report), takes the score that lost at least `ADVISE.fallMin` (2) points net, names the cause that cost the most (the slow drifts « conduite propre » and « on oublie » are left out, « retour vers votre cible » kept: it is what lowers trust when rivals deliver better), says what to do about that cause (`FALL_DO`, or how the score goes back up, `FALL_UP`), then the points lost and the cause (`VOICE.fall`), the same score and cause at most every `fallEvery` (3) months (`A.said`, `fall:<score>:<cause>`); empty voyages ≥ 30 % of the last 90 days (at least 3 voyages; a
voyage with a hidden parcel counts as laden, trip flag `colis`, also for the stage « Plein à l'aller et au retour »; owner's ask 2026-12-13, the
empty returns of one-way ships are left out of both, since their contracts already pay the way back: tankers, chemical
tankers, gas carriers, reefers and car carriers, every hold at `BALLAST_HOLD` ≥ `ADVISE.oneWay` (1.3), `oneWay`; their
laden trips still count, and that stage says so; owner's ask the same day, « make sure the player understands
he's not doing something stupid: depending on your ship mix, it can be normal »: the stage's « Comment ça marche » says which ships come back empty and why; and the
first time a one-way ship sails empty (`activityOf` 'lest'), the advisor says once per game, whoever it is, why that is
fine (`VOICE.oneWay`, title « Retour à vide », kept in `A.done.oneWay` across an advisor change)) → take a cargo that ends where another one waits (never from Viktor: his dark jobs are taken with empty holds); the least cost-effective ship since purchase (owner's ask 2026-12-09, the 6-month loss tip flagged ships on long
routes just before their freight was booked): « Rentabilité » = result since purchase, trade cargo on board at cost, per
year, against the price paid (`shipYield` in `sim/core.js`, the same figure as Office › Results › By ship, sort
« Rentabilité »), judged with `ADVISE.yieldShips` (3) ships owned `yieldMonths` (6) months or more, when the worst one
makes less than `yieldShare` (half) of the fleet's median or has lost money since purchase; at most every `yieldEvery`
(6) months, never the same ship twice in a year (`A.said.rent`, `rent:<ship>`); one line per advisor (`VOICE.rent`); a ship under 60 % condition → more breakdowns and detentions, repair; then one per path: « Le plus riche » (Petruța), cash over 20 %
of net worth with no debt (one more ship; from `FLEET.free` ships, sell a small one and buy a bigger one); « Seul maître à bord » (Max), your own debt past `BREAK.watch` (85 %) of your credit limit while a rival has spent against you (`ownDebt`:
pay back before it can break you), else a rival over its limit whose top spender is you (`breakNow`: the claim, in 🚩 →
Classement), else one whose top spender is someone else (`breakRace`: outspend them by hitting its business in the war room); Grace, the order of the seas under `ORDER.low[0]` (40) (→ emergency aid, a cheating shipper denounced, a port's informant to point customs at a rival's dark cargo; the higher the order, the more premium contracts and the fewer pirates), else oil loaded in the last month (→ useful goods); Leo, a rival within 10 % of one of your (numbered)
records; Viktor, a ship of yours docked in a shady port, or arriving there within `ADVISE.parcelDays` (10) days, with
no parcel aboard while parcels wait there → the best pay, read the search risk, then decide; last, the
current stage said again with its progress in the title, at most once every `ADVISE.remindMonths` (3) months
(`remindLast` 6 on the last stage), and not when the next stage opens within the month.

Viktor's gang lines (owner's ask 2026-12-08: « I still do not understand as a player when a big dark job is going to
get me offered »; in v0.036 he named every job a trusting gang posted, which came to about 39 lines a year with three
gangs; reworked 2026-12-10, owner's words: « he keeps pinging people like a broken record about contracts. He can tell
you you can get dark contracts at a given city because you earned their trust, but that's it. Players will need to go
there to see if there's contracts »: `viktorDark` in `sim/advisors.js`, title « Affaires noires », outside the monthly
tip, only with Viktor picked). Since 0.037 (stars): once per city and per new star (`A.gangs = { port: star }`), one line (`STAR_SAY`): ★2 « activate
your contacts, they will have favours to ask », ★3 « their dark jobs wait for you at the quay », ★4 « nobody will search your
ships there » (at a shadow home, ★2 once, when Viktor is picked). Never a job, its goods, pay, destination or deadline. A star
lost and won back is not said twice ( a game saved before 0.037 counts the
gangs that already trusted Viktor's company, default in `fillDefaults`). Nothing while the Mafia holds a vendetta in
that country (`vendettaOf`: no offer comes there); the city is named when it ends. The route speaks first:
when the stage it opens that day already explains that star and names the city (« Les services » for ✮2, « La première
affaire noire » for ✮3), the star's own line is not said on top. When the sanctions lift on Iran and Venezuela is announced (`state.embargo.next`, `EMBARGO_LIFT`): the gangs
and their boards stay, only sanctioned cargo stops there, and both still count for the victory; once per announcement
(`A.said`, date per key, forgotten after a year, for every advisor). Gone: the per-job lines with veiled goods
(v0.036), the shared-board warning when a rival works the same gang (`ADVISE.rivalEvery`; the port page and the shadow
medal page show the rivalry line, `rivalLine` in `ui/dark.js`), the en-route lines and `ADVISE.darkEvery` (v0.036), the arrival « miss » line (`advisorDarkMiss`). His monthly
parcel tip, « Le gros coup » (once per big job) and the stage reminder (every `ADVISE.remindMonths`) stay.

### On course or really behind (`sim/course.js`, owner's picks 2026-12-18)

The owner: advisors should tell players who are really too far behind, never in the first 18 months (« early game is all
about development »), and suggest a change of course « only if the current player is really behind the others, and if
another path would look better; if not, there's no point in changing ». One judge, `standOn(state, c, path)`, serves the
advisors and the computer leaders (who change plan with it). It only compares the companies of the same game, so it
needs no measured pace:

- From game month `COURSE.from` (18), every `COURSE.every` (3) months on the 1st (`courseDue`), it reads how close the
  company and the most advanced rival on that path are (`closeness(...).frac`, the road below, the same % as the rings
  since 2026-12-20; the thresholds below were set on the older scales and wait for the owner's review).
- **Dans la course** (in the race): no rival more than `COURSE.behind` (10 points of 100) ahead. **En retard** (behind):
  10 to `COURSE.far` (25) points. **Loin derrière** (really behind): more than 25 points, or a rival past `COURSE.alarm`
  75 % (the official warning) while the company is under 50 %.
- « Le plus riche » (Petruța) has no ring: each company's net worth is pushed to the deadline at the pace of its last
  `COURSE.pace` (12) months (`company.history`, weekly), `COURSE.endless` (36) months ahead in a game with no end;
  under `COURSE.rich` 90 % of the biggest = behind, under 75 % = really behind.
- `lagOn`: the part of the victory where the leader is furthest ahead (the medal's part label). `otherRoad`: another path
  where the company is in the race with at least `COURSE.road` (25 points) on it, the closest one if several; none =
  nothing to suggest.

The advisor's card shows the word of its path under the objective name (`.adv-obj-course`, green / amber / red; never a
number; `advisor.course = { word, path, t }`, judged again at once when the player changes advisor, saved, default in
`fillDefaults`). When the word is « Loin derrière », on a check day, the advisor says so once every `COURSE.say` (6)
months (`A.said.far`), title « Loin derrière », in place of the monthly tip of that month (`farWarning`): who leads, in its
own voice (`VOICE.far[id].open`); then, when `otherRoad` finds one, that path and its advisor (`VOICE.far[id].road`), else
the move for the lagging part (one or the other since 2026-12-22, to stay short) (`LAG_MOVE`: one sentence
per part, the move first, then why; a « Tenue » part means the leader already holds its countdown, so the move is how
to slow it, `BLOCK_HOW`; on « Le plus riche » the line is how to grow net worth; a part without a move of its own: the current stage's name).
Switching stays the player's choice (one free change a month).

The computer leaders read the same judge to change plan: after `COURSE.switchAfter` (2) checks in a row where their plan
fails (« Loin derrière » on it, or more than `COURSE.far` behind the rival closest to any victory, `raceTop`), at most once
every `COURSE.switchEvery` (24) months, to a plan where `otherRoad` finds them in the race, else back to plan A, and
never to a plan the same check would call failing at once (`steer` in `sim/leaders.js`, [16](16-ai.md)). The advisors keep reading one path at a time.

### How close to each victory: the road (`sim/closeness.js`, owner's asks 2026-12-18 and 2026-12-20)

The owner, 2026-12-20, on the two scales before (the rings counted finished steps only, so a legend plan read 0 % for
years; the second scale averaged its parts with equal weights, so a conqueror read 80-95 % with no rival bought): « these
numbers are fucking stupid »; « build an elaborate system, based on the data available, weighting the different
distances between the goals of the game and the estimated time you might have to reach those goals »; « the % has to
rise when you are getting closer from achieving different parts that lead you to achieve the victory. Breaking those
down in steps is the advisor's job. Your code needs to give an estimate about how far is the win ». One scale since:
`closeness(state, c, kind)` → `{ frac, eta, parts: [{ key, id, frac, days, len }], … }` feeds the rings, the alerts,
the victory page, the judge above, the advisors and the computer brains (`victoryProgress.frac` reads it through
`setRoad`, so `victory.js` does not import it).

Each victory is cut into **parts**, each a value of the game going from where it is to what the rule asks:
- its **distance**: what is left, in its own unit;
- its **pace**: what the company gained on it per day over its last `ROAD.months` (12) months (`company.closeLog`, one
  reading of every value on the 1st of each month, `CLOSE_LOG` 13; net worth from the weekly `company.history`);
- its **time** (`days`): distance ÷ pace; never (Infinity) when the value stands still or falls;
- its **length** (`len`, its weight): the whole part at the best pace any company of the game has shown on it over at
  least `ROAD.steady` (6) months, kept for the game (`state.roadPace`, never lowered: a finished part stops moving, its
  length stays); none yet, today's best pace; nobody ever moved on it, the whole game (`settings.duration`, or in a game
  with no end the time played plus `ROAD.endless` 36 months); finished with no pace known, the middle length of the
  path's other parts; never more than the whole game. Money parts are read as growth (the office level from the
  company's starting net worth, its size against a rival): doubling from 5 to 10 M$ takes as long as from 50 to 100 M$.
  Their reference is the best average growth of a company since its oldest weekly reading (once it is 6 months old;
  before, the best of the last 12 months): a long average barely moves from month to month.

**The %** (`frac`) is a share of time: the road done over the road done plus the time left to the company,
`p·T / (p·T + eta)`.
- `p` = the share of the road done, each part at its common length (`len`). Where k parts of n are enough (5 records
  of 8, 5 deeds of 8), that group counts its k smallest remainders over its k shortest lengths, so it stays continuous
  when one part overtakes another.
- `T` = the whole road at the game's best pace, its parts chained as the rule chains them: parts together, the longest;
  5 of 8, the fifth shortest; the countdown after; for sole master, the level, each rival's size (or debt) and the
  board's attempts together, every rival's cash one after the other, then each vote or claim.
- `eta` = the time left at the company's own pace (below), the whole game when there is none.
So the % rises when a part moves and when the time left falls, and falls when the company stalls. At 75 % the time
left is a third of the road done; 0 at the start, 100 at the win. `pre` = the same % without the countdown
(`beforeClock`). A company that can never buy or break (blacklisted, or a computer company that is not a conqueror
and has no leader who could switch plan) has no sole master road: 0, no estimate (« sur la liste noire », « ne rachète
personne »).
**Accuracy test (2026-12-20, 8 leaders' games, 12 years, `tools/analysis/accuracy.mjs` on PR 302):** office level,
deeds and countdowns were estimated right (real ÷ estimate ≈ 1.0); both winners ranked first on that path's % 12 and 6
months before winning; 3 months out both estimates were right. It also found what this section fixes: the % was the
share done alone, so companies two or three years from a win, or stalled on their last part, passed 75 % (21 first
crossings for one win; Amani at 89 % two years before her legend win), and the owner refused to move the warnings
instead (« Your solution is to cut the alarms relying on your % estimate rather than fix your shit »); board attempts
counted a year early; the 5 nearest records or deeds were picked again each month; money lengths followed today's best
growth, and a rival growing as fast as the best weighed the whole game; three computer leaders off the conqueror plan
had a sole master road. A second run on the time ratio (0395cc9): 75 % first crossings 21 → 3, 90 % 9 → 1, all sole
master, inflated by two lengths fixed since: the break route's debt leg measured at the rival's own debt pace (now the
best debt pace of the game, `roadPace.debt`), and rivals already taken out weighing the average of those still standing
(now a standard takeover: ×`TAKEOVER.size` at the best growth, plus the vote). Estimates there, real ÷ said: level
0.93, deed 1.0, record 1.26, order 0.9, stars 1.36, rival size 0.79, cash 1.56, debt 2.13, board 2.0. The computer
brains read this %, so that run's games differed from the first (0 wins instead of 2). A part with no pace for 12 months was done later in under 10 % of cases for records, deeds,
rivals and reputation (42 % for office level; none for stars, list and order), so « pas à ce rythme » stays: the best
pace seen in the game would also have been 2× too fast for rivals and 6-7× for records and reputation.
**The estimate** (`eta`, days; `null` = not at the company's pace) chains the parts' times the way the rule does: parts
needed together, the longest; five of eight, the fifth shortest; the countdown after. The victory page shows it beside
each company's % (« ≈ 8 mois », « ≈ 3 ans », « après la date limite », « pas à ce rythme »; title: at the pace of its
last twelve months).

- **Seul maître à bord**: `level` (assets towards level 3, `TAKEOVER.minLevel`, as growth); one `rival` part per rival
  still standing, its shortest way out: **buy** = `size` (log of your net worth over his towards ×`TAKEOVER.size`, at
  your growth minus his), `cash` (net cash towards the price and fee at the lowest offer giving one chance in two,
  `TAKEOVER.aiOdds`, else +100 %; its pace the better of net cash and assets: earnings can stay in the till), then
  `vote` (expected tries 1/p, `TAKEOVER.waitDays` between two refusals, `bidDays` for a player's company; never if his
  shareholders refuse even at +100 %); **break**, only for his top spender = `debt` (his debt towards his credit limit,
  at the pace of the gap), `cash` (his price), then `BREAK.graceDays`. A rival part weighs the time to take him out
  (size and cash together, then the vote or claim), at most the whole game; where both ways exist, its % is the more
  advanced way (among those with an end at the company's pace, if any), its length the shorter, its date the sooner, so
  switching from buy to break no longer jumps; `size` and `cash` are read over three months (today and the weekly net
  worth readings of both companies; today and the last two monthly cash readings), only today saying the rule is met
  (the accuracy verdict of 2026-12-20: sole master moved over 5 points in 18.5 % of months, drops from cash 127, size
  116, buy / break switches 114); a rival the company took out itself
  (bought, broken, dismantled) is road done and weighs the average; one gone without it (bankrupt, bought by another) leaves its road.
  `board` = the board's buying attempts (`pact.buys`) against those needed (the votes' expected tries, one per claim),
  weighing the July meetings it takes to grant them (`PACT.buys` 3 at best a year). The estimate takes them one by
  one, the first ready first, one vote or claim at a time, each one's cash on top of the previous ones', and waits for
  the meetings when attempts run short: attempts come only at the meeting that judges a kept « rachats » promise, so
  with none running, a year after the next meeting (the accuracy test of 2026-12-20 found board estimates 2.3× too
  short before this). Each `rival` part carries its `legs` (size, cash, vote; or debt, cash, claim) for the recorder. With no estimate, `stuck` = `{ why, ids }` says what blocks and which rivals:
  `grow` (its growth is not above theirs: « doit grandir plus vite que ses rivaux », the owner's ask 2026-12-20, read
  first), `level` (its net worth did not rise below level 3: « doit grandir »), `cash` (its net cash and assets did not
  rise: « doit mettre de l'argent de côté »), `vote` (their shareholders refuse even +100 %: « leurs actionnaires
  refusent »); the hover names each rival, then the rule. `null` when readings are still missing (first month of a game
  or of a save from before the road): the page then says « pas à ce rythme », as on the other paths.
- **Compagnie légendaire**: 5 records of 8 (`VICTORY.legendRecords`; the estimate takes the fifth soonest), « Toutes les
  escales » filling two of the five places (`recordWeight`, in the share done, the whole road and the estimate), each
  record by the one rule of the honours review (2026-12-20, X2: `checkRecords`): free, its value towards the threshold;
  held by another, its value towards the holder's kept value + 1, at your pace minus his while his own value is at
  that kept value (it never falls); values count real voyages and ships kept 90 days only (X1, `RECORDS[id].value`).
  A complete record held by another (« Toutes les escales », `binary`) can't be taken: 0 and no estimate, its length
  the whole game; its holder gone (bankrupt, bought), matching it is enough. A record counted first by something else
  than its value (`RECORDS[id].progress`: « Tout l'avenir à bord », 6 future goods before the tonnage counts, PR 309)
  reads its own gauge below the threshold (`gateLeg`, logged as `p.<id>`); free, that is enough; held by another, the
  part chains the gauge and beating the holder's value (its length at the game's best pace), and has no date until the
  company's own value moves. Every record's weight comes from `recordWeight`, so a new weight-2 record needs nothing
  here. `hold`. `recordReach` (a record's %) is what the legend and counter brains read to pick a record.
- **La plus respectée**: `level` (towards `VICTORY.repLevel`), 5 deeds of 8 (the fifth soonest for the estimate; each deed's progress,
  `DEEDS[id].progress`, so the v0.057 thresholds: Corsaire 7, Partenaires fidèles 10, École de la mer 10), `rep` (50 → 100;
  at its ceiling it waits for the deeds, `repCap`), `hold` (after the rest). « Sans tache » (`HONOURS.cleanDays` 360
  days without an incident at office level 3, `cleanLevel`) is a clock, not a pace (`cleanLeg`): an incident restarts it,
  which on the old pace read « never ». Its time is the days left in the run, knowing the company's incidents over its
  last 12 months (a monthly reading of `clean` days shorter than the one before plus the time between: at least one
  incident): at λ incidents a day, a run of L days with m left ends on average in (1 − e^(−λm)) e^(λL) / λ days (m with
  no incident); the level at the same time. Its length is the whole run, L days.
- **La flotte fantôme**: `list` (infamy towards `BLACKLIST.infamy`), one `stars` part per embargoed country (missions
  done for its gang from ✮1 to ✮4, `MISSIONS` 10 on `MAFIA.ladder`), `order` (the world gauge from rest down to
  `VICTORY.shadowOrder`, at its own pace; its length at the strongest company pull minus the monthly drift back),
  `hold`. During the countdown, another eligible company pulling harder: no estimate (the win would be hers).
- **Countdowns that wait (war room, PR 311).** The road reads the fields `sim/victory.js` reads (`c.contests`,
  `c.doubt`, `c.contactDebt`), without importing `sim/warroom.js`. Legend: an open inquiry on one of its records adds
  `hold.wait`, the time to redo the proof at the proof's pace since it opened (`proofProgress`, given to the road by
  `setProof`; no progress after a month, or no hook: no date); it runs alongside the records, and the countdown comes
  after both. Respect: « Semer le doute » during the hold turns `rep` back into a part, the time back to 100 at the
  reputation pace since the doubt (`paceAround`: the pace from the first monthly reading after it, else the 12 months
  before it, so the drop itself is not the pace back). Shadow: a lost gang star keeps the frozen countdown's days, and
  the time to win the star back is in its `stars` part. Sole master: « Barrer ses rachats » weighs only on the next vote
  if it comes before the bar ends (`tries` = 1 + (1 − p_barred) / p); the offer is picked on the odds without it. The v0.057
  honours review left these rules as they were: the shadow bank (40 % of the fleet, 60 % for « Ennemi public numéro un »,
  `core.SHADOW_BANK`) and « Sans tache »'s +10 % credit only move credit limits, which the road reads through
  `creditLimit` (a rival's `debt` leg on sole master); « Le fossoyeur » (×1.3 towards disorder) reaches `order` through
  its pace and the pull.

Measured on one computer-only game (seed 1, 2026-12-20; new % / estimate, then the old ring and old second scale): the
virtuous company at year 4 (127 M$, no rival bought, two small rivals ready within 3 months, the builder at 89 M$ out of
reach) sole master 51 % / 5.6 years (ring 0 %, second scale 85 %); at year 6 the builder has outgrown it: 28 % / never
(80 %). The builder at year 6 (two records held, three near): legend 78 % / 2.4 years (ring 20 %, second scale 44 %).
The shadow company at year 4, infamy 0: shadow 9 % (23 % / 29 %).

`frontRunner` (once per game day) ranks every company by its closest victory. **Who threatens a company** (`threatTo`,
`LEAD_RULE`): the rival closest to any victory, at `front` (0.5) or more, with `ahead` (0.15) over that company's own
closest victory. (First built as « 15 points over every other company »: in the first test games, 2026-12-19, two
companies racing neck and neck never left anyone 15 points ahead, and nobody countered.) The computer brains read it
without the hold part (`beforeClock`, `threatTo(…, true)`, since v0.054; the parts' weighted share without `hold`): how
close a rival is to starting his countdown, so counters start before it; the advisors keep the whole scale. The roads
are computed once per game day (cached).

### The advisor names who leads (`leadLine`, owner's ask 2026-12-18)

« Your advisor should tell you that this player is currently leading because he sees this »; « no need for the advisor to
point the threshold himself ». On the 1st, when a rival threatens the company (`threatTo`) and it is a new leader or a new path
(`advisor.lead = { key, t }`), at most every `ADVISE.leadEvery` (6) months (`A.said.lead`), the advisor says it, title « En
tête », in place of the monthly tip (one line a month: the « Loin derrière » warning goes first): who and towards which
victory in its own voice (`VOICE.lead`), then how to slow it (`BLOCK_HOW`). The why stays on the card (`leadWhy`, one whole sentence per case, singular and plural apart: rivals bought or broken and the office level; records held;
reputation and deeds; blacklist and family countries; « Son compte à rebours tourne déjà »). No closeness number is shown. The advisor's card shows an « En tête » block (the leader's portrait for a
computer leader, its colour otherwise, the victory, the why) above « À freiner », live.

## Balance targets (CLAUDE.md)

Victory roughly around year 10, every path wins sometimes, none always. See the results history in
`CLAUDE.md` (`node tests/victories.test.mjs`).

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Advisors that hold your hand (owner, 2026-12-22: « can we get a rework on the advices that the advisors give to the
  players? they need to be short, and explain how some things work in the game, especially core things on some victory
  paths », « they need to hold your hand so you do the right things in the right order to be efficient »; the same day, on
  new players: « too many informations in front of me, and too little help to understand what matters »; card the same
  day: « Yes, all five advisors »): one small step at a time, in the efficient order; what to do now, then why; 25 words
  at most for a spoken line, 40 for « Comment ça marche »; the basics first, the same for the five; one line a month at
  most apart from a step just finished; « Montrez-moi » opens the screen. Any new advisor line follows this.

- Advisors swapped (owner, 2026-12-21: « Since the domination game is more about Buying and shareholders and all. I
  think it makes more sense to have mako on domination, and Petruta as the general advisor, knowing more of everything »;
  card the same day: « Petruța presents the tour »): Max Mako guides « Seul maître à bord », Petruța guides « Le plus
  riche », is the default advisor and presents the guided tour. Each road kept its stages, goals and numbers; only the
  spoken lines changed, rewritten in the new speaker's voice. No new tip: the general role is the richest road's watch
  over every rival (« À freiner », who leads). Art unchanged (Max's evening skyline suits a buyer, her quay a harbour
  master); the box colours follow the victory.

- End-of-game newspaper (owner, 2026-12-20: « That's actually quite a good idea »; look A « La une » chosen over B « La
  frise », the choice left to the thread): it comes after the ending and never replaces it (« the ending is not removed,
  this is supposed to be after, right? »): the film and the results stay as they were, the newspaper is one more button.

- Victories (owner's design, "civilization approach"): the time limit still decides if nobody wins.
  Owner's rules for balancing them (2026-12-07): simplify while balancing (remove a rule or move an existing number,
  and say what the player has to learn), and never slow a victory with waiting time (a longer hold, a longer gap
  between buyouts: "the player just has to hold, the gameplay becomes very passive"); a slower path must give the
  leader more to do.
  Sole master on board (« Racheter ou briser », owner's picks 2026-12-19/20): every rival bought, broken or bankrupt, at
  office level 3. The seas (« Maître des mers », 2026-12-15 to 2026-12-19: hold 5 of 7 seas by tonnes loaded, 12
  months, sea dues and shippers' fund) were dropped by the owner: « I think we need to stop building sole master with
  holding the seas. it was a good idea, but it's too complicated to understand, to make AI play around, and it proves
  to be unbalancable. I want to revert to trying to build a player that will try to bankrupt or buy other players ».
  Lessons kept from the seas: never points by ship size (« this is making people swarm small boats everywhere »); a
  higher bar to take something only helps the biggest fleet (« You keep adding weight on this, making it only worse »);
  never pay a rival for merely standing second (« So... the best plan is to stay second and cash in? »); no 100 % cash
  moves (« i'm afraid of 100% cash moves »); and a takeover with no drawback is what broke the sole master before (« Why
  taking everything without drawbacks? I want to remind you that sole master was broken too before »). So the claim
  keeps every cost of a buyout (price above net worth paid in cash, debts taken on, large-fleet costs, the pact limit,
  the reputation blend) and adds −10 virtue; only the top spender of the last 12 months can file it, and the target
  gets 30 days (« 30 days for everyone »). Blacklisted rivals can be bought and are dismantled (« Now that it makes
  money, it should be able to be bought. However, when this happens you dont absorb, you dismantle the company if it
  has infamy. Some ships can be sold, other become pirates. »); their infamy holds their shareholders back like
  reputation (« Yes infamy has an impact on the odds. The same way respect does, it makes your share holders keep the
  company », then « Like trust »). Buyout attempts come from the shareholders' meeting, in place of the promise's extra
  ships (« The right to try a buy out is earned during the share holder meeting. If you want to buy a company, you need
  to convince your board first, by delivering. The board will give you either boat slots, or buying attempts for next
  year. Not both. »), and the gate is level 3 (« We can remove level 5. Level 3 is enough. A player that will take
  buyying attempts will sacrifice his growth. »). None of it measured yet. The other paths: the most respected (reputation 100: ordinary gains stop at 95,
  each of the first five of nine deeds raises the cap by one; level 3 (owner's pick 2026-12-10, level 4 asked for the
  sole master's 100 M$); then held six months at 100, with 30 days to get back after a fall (`repHoldGrace`),
  so rivals warned at 75–90 % have a window to strike), legendary (hold 5 of 9 exclusive records for 6 months, two of
  them counting double;
  numbered records can be broken; owner's pick 2026-12-20 (X1, X2): only real voyages and kept ships count, and one rule
  takes a record: be first over the bar, then do more than the holder; a complete record stays with the first (the
  paper records of 2026-12-06 are gone); owner's pick 2026-11-29: records you go after,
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
- Advantages of the honours (owner's pick 2026-12-08, "records, deeds and misdeeds should give some kind of rewards or
  capacity"; `sim/perks.js`, table in mechanics doc 15): every deed, record and misdeed gives its holder one advantage
  in its own field, written on the honour before it is earned (`perk` text, « Avantage : … »). A deed's advantage is
  kept for good (except « Le Juste », the one deed that can be lost and won back); a record's or a misdeed's leaves with it, and the news says so. What is already signed stays as signed
  (contract pay and payment outcome, a parcel's pay and discretion step, the length of an embargo mark, a war room
  move's leak and step, a yard's delivery date): an advantage changing hands never changes a risk on the way (rule 1).
  A new honour gets its `perk` and its function in `perks.js`, called where the rule is computed so the screen and the
  roll agree. Knobs: `PERKS`. Not measured yet (next full balance check).
- Honours review (owner's picks 2026-12-20, on the review of all 23 honours): cards read name, goal, gauge, advantage
  (« having one paragraph explaining it is not game ready »). « Frais de siège » is renamed « Frais de grande flotte »
  and L'Armada frees 2 ships (« make it raise the fleet to 2 more ships, not 1 »). L'ami des villes: tenders paid 10 %
  more. Le coup de l'année: golden deals +30 %. Le brise-glace: « Master of north. Your ships with ice hull can navigate
  through the artic pole as if there was no ice », « port arctique » hoverable with the list. Toutes les escales: « A
  delivery, a trade sell, a contract signed or a trade buy should all count for the city being done. Parcels too »,
  « the perk should be no more port fees », « This record counts as 2 records ». Main tendue: « keep both perks ». Sans
  tache: « 12 months without any delivery incident, Level 3 required (we drop all the other requirements) ». Partenaires
  fidèles 10. École de la mer 10 (« this one just comes for free provided you don't sell all the time »). « Le couteau
  dans le bureau » becomes « Menace mondiale » (« its the description of the misdeed, it shouldnt be its name »).
  Briseur d'embargo: « allows 1 boat per month to go to a port that is excluding you ». Ennemi public numéro un: the
  highest infamy on the blacklist; the shadow bank lends 40 % of the fleet, 60 % for its holder (« make it 40% and this
  perk will raise it to 60% »). Le fossoyeur: « a 30% bonus on the order gauge to all your actions influencing the order
  gauge towards the disorder ». Kept as they were: Lanceur d'alerte, Le Juste, Mers propres, Grand pavois, Corsaire,
  Réglé comme une horloge (numbers asked first), Tout ce qui flotte, La flotte complète, Le passeur, Le marionnettiste.
  Second answer (14:39 UTC): « Sans tache : yes, i want a real perk » (his card pick: the bank lends 10 % more of the
  fleet, above the pact's ceiling), « Corsaire : 7 it is », « yes, build X1 and X2 »: X1, only real voyages and kept
  ships count for a record from the start (the paper / solid split and the honest move are gone); X2, one rule to take
  any record or misdeed, be first over the bar then do more than the holder, a complete record (66 of 66 ports) staying
  with the first. None of it balance-tested.
- New record « Tout l'avenir à bord » (owner's asks 2026-12-20): « the record is basically the one player that
  transported all the new goods, and the lowest tonnage accross all new goods is the tonnage value (so the record can be
  beaten). This record would also count as 2 »; « let's say 6 goods of 8. That will allow players to try it sooner,
  but... it's a tough one, you need a lot of recent ships »; « Ask the designer to create a new trophee. For the office
  case: nobody needs 9 places. No game goes above 5 trophies in the case ». Name and advantage (contracts of the future
  +20 %) were the proposal's defaults; the legend still needs 5 points, now of 11. Not measured.
- The most respected, round 2 (owner's notes on the respect proposals, 2026-12-19): the floor of 95 was « a pretty big
  pass »; instead, a fall under 100 must be won back within a set time (`repHoldGrace` 30 days) or the six months start
  over. A « super power » for council members, shaped as an event: the council's backing (90 days, +5 for the hold, no
  world measure that year). Loyal shareholders: points above 85 weigh 2.3 against a buyout, the first 85 still 0.3. Five
  deeds stay, the aid deed gets easier (an aid call answered in full counts double, `HONOURS.aidFull`); more ways to earn
  virtue were asked (a parade, its own thread). Office level 3 stays: an AI that stays poor is an AI failure (« like a
  player in RTSs that is first taking some extra bases before switching to his win strategy »). Legend's bar is never
  lowered (« make players do and achieve more things, not win more by just existing »). None of this was balance-tested
  before v0.051.
- The Salon naval parade (owner's idea 2026-12-19: « a scheduled parade where you need to send a few ships to
  participate to an event? (you need your ships to look good) »). His picks on the proposal: « once a year is enough:
  that could be actually a salon du bateau », inside the January Salon naval; « each company can send up to 3 ships »;
  « the ship age should play here (old ships shouldn't be able to win the maximum) »; « a pristine ship that is recent
  should still make 2 virtue, but score 4 stars. Electric ships should also score a bonus star »; the first numbers
  were « a huge injection of virtue, and it's way less expensive than aid », hence 0.5 per anchor, 2 per ship; « if you
  want to make a deed of it, make it winning it when you win the contest 4 times ». Anchors, not stars: « Anchors make
  sense. It's the logo of the game … very low risk of confusing it for anything else » (golden anchors « may be a bit
  too much », the finish is his pick on the icon thread's samples). The jury's favourite: « a jury attributing one
  anchor based on hidden things », picked with ½ virtue above the cap, « one extra, depending on which ship is
  winning ». Not balance-tested. The ceremony: « no anchors preview » before the day, then « the announcements of the
  new techs … we switch with an animation to the rating of the boats, with a small illustration … the scores of each
  enlisted ship grouped by players (a small comment near each ship with 1 or 0 stars only pointing out their issue).
  Then the extra anchor comes from the jury … Then we can see who won … the winning ships parade near the docks under
  confettis », « a message telling see you next year, and the salon's panel disappearing the same way it came »;
  entry B « Projecteurs » picked with « slide up slower, be bigger, and red curtains should open inside the card »
  and the scene sound; decoration « Both » (valance and flags) with the curtains removed once animated and « slightly
  bigger flags for organizers ».
  Sabotage: « an option for the shadow fleet to sabotage the parade, and earn some chaos points » (« making the order
  gauge going left », « options to make it fail for the nice guys »); of the two proposed (paint one rival's ships to 0
  anchors for 1.5 M$, or a fire ship that calls the whole parade off) he picked « Only spoil the whole parade »: the
  fire ship alone, with the proposal's numbers (✮2, 6 M$, order −8, caught 25 % sliding with the order like customs,
  caught → named, virtue −6, a fine of half the price, order +3; no warning to the victims).
  Then (12:29 UTC): « the shadow fleet only able to prevent the last part of the gala, the parade with the winning
  boats. This would impact also the virtue gains », « another animation about the ships that were supposed to parade
  stuck, rather than the thing burning »; and « make a button for the jury's favorite to pop, so it doesn't just pop
  up without the player to make his own suspense ». Virtue lost: built on the recommended option (winners lose all
  their show virtue, the others keep theirs), pick pending on his card. For the picture he picked the scenes thread's « lock gates jammed »
  (ships waiting in the lock basin behind a gate with a broken capstan), so the sabotage is shown as « Saboter l'écluse ».
- **Trust for the Pavillon d'honneur** (Clement 2026-12-19, 20:54 UTC): « Could the winner of the boat gala actually
  win respect points, meaning virtue and trust? » Picked on his card (20:57 UTC) « +3 trust target for a year », over a
  one-off +2 trust (fades within a few deliveries) and virtue only. Not balance-tested.
- **Blocked parade** (Clement 2026-12-20, 01:30 UTC, answering the virtue card in words): « They do not lose virtue.
  However, they do not win it either. Only the trust gets credited. And the order gauge is affected negatively. » So
  the winners gain no show virtue (`keep.winners` 0, as built), keep the Pavillon's trust line, and the order of the
  seas drops by 8 as built; the other entrants keep their marks' virtue (`keep.others` 1, unchanged).
- **Reminder a month before** (Clement 2026-12-19, 14:56 UTC): « make the salon du bateau as an opportunity 1 month
  prior (on top of the initial message). That would help keeping an eye on it. » The card already shows from the
  announcement; a month before it comes back (even if closed) with the FLASH, plus a reminder of your entries.
- **One victory %, an estimate of how far the win is** (Clement 2026-12-20, 11:59-12:12 UTC): « these numbers are
  fucking stupid »; a % that sits at 0 for most of the game helps neither the computer nor the player; equal weights per
  step « cut corners »; « build an elaborate system, based on the data available, weighting the different distances
  between the goals of the game and the estimated time you might have to reach those goals »; « the % has to rise when
  you are getting closer from achieving different parts… Breaking those down in steps is the advisor's job. Your code
  needs to give an estimate about how far is the win ». Built as the road above (one scale, parts weighted by their
  length in days at the game's best pace, the estimate at the company's own pace). Not balance-tested; the thresholds
  that read the % (alerts 75 / 90, `LEAD_RULE`, `COUNTER.full`, `COURSE`, the war room's 0.6: `AI_WAR.from` and `aheadOf`) were set on the old scales.
