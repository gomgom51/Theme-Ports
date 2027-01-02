# 15 · Levels, honours, victories

Files: `data/offices.js` (`OFFICE_TIERS`), `sim/victory.js` (`VICTORY`, `victoryProgress`,
`levelsDaily`, `victoryDaily`), `sim/honours.js` (`HONOURS`, `DEEDS`, `RECORDS`, `EVIL`, hooks),
`sim/perks.js` (`PERKS`: the advantage each honour gives, one function per rule),
UI: `ui/victory.js`, office art `ui/officepx.js` (the painted room behind the Office panel, `ui/officeroom.js`; `ui/officescene.js` paints the same room in the award and level-up scenes), trophies `ui/trophyart.js`,
films `ui/bighonours.js` (records, misdeeds), `ui/bigoffice.js` (new level) and `ui/scenes-office.js` (blacklist).
Advisors: `sim/advisors.js` (`ADVISE`, `advisorsDaily`, `chooseAdvisor`, `advisorRoute`), UI `ui/advisors.js` (portraits `ui/portraits.js`), their page `ui/advisorpage.js` (`ui/seachart.js`, `ui/chances.js`);
the course judge they read: `sim/course.js` (`COURSE`, `standOn`).

## Office levels (company maturity)

| Level | Net worth | Name |
|---|---|---|
| 1 | 0 | Le cagibi du quai |
| 2 | 15 M$ | Le bureau sur le port |
| 3 | 35 M$ | Le siège de la compagnie |
| 4 | 100 M$ | L'étage de direction |
| 5 | 300 M$ | La tour de verre |

Sticky (`company.level` never goes down). Gates: takeovers and claims (they open at level 3 since v0.055, level 5 before, [14](14-rivalry-takeovers.md)), reputation victory (level 3 since v0.037, owner's pick 2026-12-10; level 4 before), prospecting
(+0.04 per level). A blacklisted company's office turns ostentatious (rooms `Nb`). At levels 2
and 3 it is a different room, not the honest one recoloured (owner's pick 2026-12-24: « do things a bit different for level 2 and 3?
maybe less red »): level 2 in bottle green (blinds, billiard lamp, swordfish, bottles in the bookcase, smuggled crates), level 3 in violet and
ebony (velvet curtains, black panther, the hat man's portrait between two sconces); the desk and the honours stay in the same place.
The Bureau button of the control panel shows the company's building at the same level (shed, house, brick headquarters, clock tower, glass tower; `ui/railoffice.js`,
owner's pick 2026-12-30); it is the honest one on the blacklist too.
A new level plays the elevator film (`office`, `ui/bigoffice.js`, owner's pick 2026-11-30, redone 2026-12-24): the old
captain rides up with his box, one floor slab per level gained (and the rooms in between), a brass floor dial lights the new
level, the lamps come on as he crosses the dark room, he sits at his new desk and raises his mug, confetti. On the blacklist he wears a purple cap with a silver badge (owner's ask 2026-12-24) and raises a glass. The office turning ostentatious on the blacklist plays the departure-board scene
(`blacklist`): the room flips tile by tile into its blacklisted version. Brass as on the Office panel's level plate,
no reputation gold, digits only. Details and sound files in [01](01-architecture.md).
In the Office panel's room, records stand in the trophy case (eight spots for ten records: each record keeps its own
spot, a record without one, « Tout l'avenir à bord » and « Le grand capitaine », takes the first free spot, `slotsOf` in `ui/officepx.js`; owner's
pick 2026-12-20, « nobody needs 9 places. No game goes above 5 trophies in the case »). The two records that count as two
(« Toutes les escales », « Tout l'avenir à bord ») stand 1.3 times taller in their spot (`DOUBLE_SIZE`, owner's pick 2026-12-20);
the new record's trophy is a glass dome over the eight goods of the future, drawn as on their market tiles, and the city key
of « L'ami des villes » leans in its cup so its bit shows (`ui/trophyart.js`). Misdeeds stand on a dark side table (there only once a misdeed is held) and
deeds lie as small medals in a sloped vitrine, each case with its plaque; hovering any of them shows it large with its
name and line (`ui/officepx.js` `spots` and `plates`, `ui/officeroom.js`). A company under watch of its shareholders' pact
([12](12-finance-bank.md)) has the board's auditor standing beside its desk, the only person ever drawn in the room
(`ui/officeauditor.js`, never in front of an honour: `watch` per room in `ui/officerooms.js`).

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
| mainspropres | Le Juste | 2 years without embargo trade, discreet parcel, dark job or dirty trick (`handsYears`). The only deed that can be **lost** (owner's pick 2026-12-09): the first such act takes it away with `justLoss` 15 virtue, its cap point, trust bonus and bank advantage (`onDirty`), and it comes back after 2 clean years; the order of the seas moves only the first time (`deedsEver`). Every screen that leads to such an act warns first (`justWarn` in `ui/risk.js`: dark job, parcel, campaign on a rival not blacklisted, embargo trade, even on a ship already marked; a fake certificate, rewritten papers and the gang's big job too since 2026-12-27) |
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
  of a year whose parade was judged, the `techshow` note opens it instead of the plain Salon naval window (`ui/notes-world.js`).
  Entry « Projecteurs »: the scenes' projector cue, the room darkens, two spotlights sweep, the panel (80 % × 85 % of
  the screen) rises slowly like a launched ship, then the year's curtain (next bullet but one) opens inside it and vanishes. Around it, a
  painted frieze across the top of the screen, matched to that curtain, and three flagpoles on each side raising the host country's
  flag (bigger, nearest the panel) and those of the companies' home ports and the other show ports. Inside, one act
  per curtain: the year's progress, shown by a ship (next bullet; no « Voir les navires neufs » button, owner's ask
  2026-12-21: it closed the whole gala at its first act; the plain window from the Neuf tab's 🏗 button keeps it); the jury's picture and its marks,
  company by company from the lowest total to the highest, anchors popping one by one and, under a ship given 0 or 1,
  what cost it (absent, the defect that got it refused, the number of defects in view, its age when 20 or more; rows
  keep `seen`, `bad`, `age`); the favourite's suspense (a gold glow hops from ship to ship until the player clicks « Ouvrir le pli », owner's ask 2026-12-19: « a button for the jury's favorite to pop … to make his own suspense »), then its gold anchor dropping on its ship, with the reasons; the Pavillon
  d'honneur (winners forward, the others dimmed, your own anchors and virtue); the winners' ships parading along the
  quay, by day under confetti and by night lit with bulbs, one then the other from year to year (`paintParade`, o.year;
  owner's ask 2026-12-19: « so there's 2, it alternates »); « À l'an prochain ! », then it leaves the way it came. « Suivant » during an act shows it
  finished; Passer and Échap close it. Animations off: each act appears at once, no curtains. The two pictures are
  the scenes thread's (`paintJury` 600 × 168, three pictures turning from year to year; `paintParade` 600 × 336, by day or by night; `paintStuck`, in `ui/salonart.js`).
  Music: « Le Grand Pavois », the author's Suno waltz (`TRACKS.salon`, `musique/salon.mp3`): its opening once, then it
  the waltz loops on the beat (`loopEnd` 37.36 s back to `loopTo` 11.26 s, 28 bars) while the panel is open (`playSong(…, { hold: true })`, `holdLoop`); the parade act jumps to the finale (`songFinale`: `finaleAt` 37.36 s, the finale then the crowd cheering, owner's ask 2026-12-19: « play the end … when we can see the boats animation parading »), then silence until the panel leaves (`releaseSong`); no file, no change.
- **The opening act** (`ui/salonopening.js`, pictures in `ui/salonscenes.js`; owner's picks 2026-12-23, below). The host
  port decides (`isEastern`: longitude above `EAST_LON`, 45° E):
  - west (Rotterdam, Hamburg, Le Havre, Vancouver), **the unveiling** (`hallAct`): in the panel, an exhibition hall with
    the host port behind its glass roof; two stagehands pull the sheet off the ship of the year, last year's ship stands
    on the left, next year's waits under its sheet on the right, the companies' banners hang above; then the plate under
    the picture gives the step's name, its gains (+) and catches (−) in few words, and next year's step;
  - east (Singapore, Yokohama), **the harbour at dawn** (`dawnAct`): a full-screen curtain with the title opens on the host
    port on New Year's morning; the ship of the year comes in behind its tug, dressed with flags; a wooden board comes
    down with the same words. « Le défilé » sends the board up and the panel rises in front of the harbour, which stays
    behind it until the end.

  The ship shown each year is `STAR` in `ui/salonscenes.js` (the model's drawing of that year). The words come from
  `stepWords` (`ui/tech.js`: `short` when the full text is too long). The timeline of the years and the small print are
  only in the plain window. « Suivant », or a click on the harbour, shows the act finished; animations off: one still.
- **The curtains and the friezes** (painted in `ui/salonrideaux.js` and `ui/salonfrises.js`, played by `ui/salonrideau.js`;
  owner's picks 2026-12-23, below): four curtains, one a year (`RIDEAUX`, year modulo 4), the same one all ceremony long, between the acts and, in the
  east, full screen under the title. 2028 a ship's bow (its load-line disc turns, steam blows, the two halves slide);
  2029 a wall of containers with the companies' colours and emblems (rows leave left and right); 2030 a square sail with
  the host country's letters and the year, hauled up by its crew; 2031 theatre velvet with a gold anchor. Each has its
  own frieze at the top of the screen: anchor chains under lit portholes with the bow; a crane beam carrying the
  companies' containers (yours in the middle) with the container wall; a sail tied to its yard by sailors, lanterns and
  the ship's bell with the sail; gold-fringed drapes with the velvet. A frieze stays above its line 66 (`LOW`) to
  leave the title and the host country's flags clear; only the velvet's long ends, at the screen's edges, hang lower. `RIDEAUX` holds the order, the pairs and the durations.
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
- The office's deed case holds 9 medals (4 + 5, `deeds` in `ui/officerooms.js`).

## Records (trophies, one holder; be first over the bar, then do more than the holder)

| id | Name | Threshold |
|---|---|---|
| armada | L'Armada | 15 ships kept 6 months, all at work at the same time at least twice (`armada`, `armadaDays` 180, `armadaBusy` 2; owner's pick 2026-12-10, the best fleet before; 15 ships owner's pick 2026-12-19, 18 before, 26 before the large-fleet costs) |
| villes | L'ami des villes | 20 city tenders won (`cities`) |
| coup | Le coup de l'année | 20 M$ profit on one voyage (`coup`) |
| ponctuel | Réglé comme une horloge | 320 on-time deliveries in a row |
| glace | Le brise-glace | 30 laden voyages to or from an ice port (`ice`), real voyages only (`solid.ice`, below) |
| produits (collection) | Tout ce qui flotte | 15 of 18 goods carried on real voyages (`solid.goods`). A collection (`binary`) since 2026-12-22: the first company at 15 keeps it (it was numbered up to 18 from 2026-12-20, doing more took it) |
| ports (collection) | Toutes les escales | business done in all 66 ports (`onPortDeal`: contract delivered or signed, cargo bought or sold, parcel picked up or handed over; a mere call no longer counts, owner's pick 2026-12-20). **Counts as two records** (`weight` 2, `recordWeight`, `recordCount`): for the legend victory, the « honneurs » promise of the pact and the image. A collection (`binary`): the first to finish keeps it |
| familles (collection) | La flotte complète | 7 of 10 ship families at once, among ships kept 3 months (`keptShips`). A collection (`binary`) since 2026-12-22: the first company with 7 keeps it, even if it sells those ships later (it was numbered up to 10 from 2026-12-20, doing more took it) |
| avenir (collection) | Tout l'avenir à bord | 6 of the 8 goods of the future (`HONOURS.future`, [07](07-ships-crew-equipment.md)) carried on real voyages; the value is the smallest tonnage among the 6 most carried (`futureValue`), read by the trophy and the proof of a contest. A collection (`binary`) since 2026-12-22: the first company with 6 goods keeps it (doing more tonnage took it before). **Counts as two records** (`weight` 2). Owner's pick 2026-12-20 |
| capitaine | Le grand capitaine | 4 Seven Seas Tridents won (`TRIDENT.record`, [19](19-trident.md)), one a summer at most; one more than the holder takes it (owner's pick 2026-12-26). Computer companies don't set out for it to counter somebody (`yearly`), it can't be contested or pawned in the war room (no `PROOF`; `keeps`) |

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
marchandises d'avenir »; held by a rival, « pris pour de bon » follows), and so does
`recordReach` in `sim/closeness.js` (the AI's legend plan and the victory %): the goods, and 0 once a rival holds it. The
« Il vous manque » list names each missing good with the ship year it needs.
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
« nouveaux ports » trust and 5 days of experience to the crew, [07](07-ships-crew-equipment.md)). L'ami des villes, Le coup de l'année, Réglé comme une horloge and L'Armada are real by nature.
**Reopened** (2026-12-26, [14](14-rivalry-takeovers.md) « Reopening a record »): a size record can also change hands when a rival has it reopened and
proves it again first (`moveRecord`, `duel`); until the end, that record and the guarantee count for nobody's legend (`duelOf`, `legendClear`).

The record's hover and the Records header say what counts (`countTip` in `ui/victory.js`). `hon.iceTrips` (every
laden voyage, paper ones included) is no longer kept.

**Two kinds of records (2026-12-22; one rule for all before, X2 of 2026-12-20)** (`checkRecords`). A *size* record
(L'Armada, L'ami des villes, Le coup de l'année, Réglé comme une horloge, Le brise-glace: 5 points) and every misdeed:
be first over the bar, then do more than the holder. Each day the holder's value rises with its own count (never
falls); any other company over the bar with more takes it, the best one first. A *collection* (`binary`: Tout ce qui
flotte, Toutes les escales, La flotte complète, Tout l'avenir à bord: 6 points) stays with the first company to
complete it, whatever the others do later; if that company disappears (bankruptcy, buyout), the collection is free
again at its bar. A rival can still contest it in the war room ([14](14-rivalry-takeovers.md)): the proof is the
same as before. The Records list shows « à battre : plus de N » for a size record, « pris pour de bon » for a
collection held by a rival (`recordProgress`); the rule texts name the four collections (`firstsNote` in
`sim/honours.js`, read by the Records list and the legend card). Old saves: a record that had a paper part (glace, produits, familles) keeps its solid part as its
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
   is taken) is on hover (`more`), and a word can carry its own hover (`term`: « port pris par les glaces l'hiver » lists the four
   seasonal ports of Le brise-glace; Murmansk and Valdez stay open all year and do not count);
3. the gauge (`recordProgress`, the deed's `progress`), with the holder at the end of the same line (« · Name », the date
   on hover, or « · libre »); a deed earned shows « Gagné le … »;
4. the advantage (`perkLine`), a few words (`perk`, owner's ask 2026-12-20 « rework the bonus phrasing to make it shorter
   (hoover extra details if needed) »: « Contrats : +3 % », « Crédit : +10 % de la flotte »); the full sentence is on
   hover (`perkMore`), also in the office room's pop-up and on the Salon naval screen. Notes still quote `perk`.
The deeds page's title says what the victory needs (« Hauts faits · 0 sur 5 nécessaires, 9 au choix »; « 0 / 9 » read as nine
needed, owner's pick 2026-12-24). Headers are one line (deeds: « Plusieurs joueurs peuvent les avoir. Les obtenir augmente votre réputation maximum. »;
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

- A deed is kept for good, and so is its advantage. One exception, said wherever the rule is: « Le Juste », lost at the first slip.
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
| Main tendue | Aid paid at full price (the voyage's whole cost, `charity.cost`, when everybody else carries aid unpaid since 2026-12-30; owner's pick 2026-12-20, « keep both perks »), and no port fees in the cities helped (aid delivered on time there, kept in `hon.aidPorts`) | `aidPay` 1 | `aidRefund` / `farePay` (`sim/perks.js`), fixed at signing (tag « ❤️ prix plein » on the contract, `honourPayTag`); `portFeeK` in `eco.shipPortFee(ship, port, state)` |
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
| La flotte complète | New ships cost 5 % less (owner's pick 2026-12-25) and yards deliver 20 % sooner | `newShip` 0.05, `yard` 0.2 | `newShipK` in `actions.newBuildQuote` and `yardDealPrice` (cancelled orders), `yardK` in `actions.buildDays`; fixed at the order. The ship keeps its full value and resells at 95 % of it, so buying to resell gains nothing |
| Tout l'avenir à bord | Contracts of the future pay 20 % more (proposed 2026-12-20, kept by the owner without another pick) | `future` 0.2 | `contractK`, fixed at signing |
| Le grand capitaine | Two prizes at every trident won from the fourth on: the host's, then another host's, chosen the same night. Losing the record doesn't lose it (`keeps`) | `TRIDENT.record` 4 | `sim/trident.js` `gala` (counts the wins, doesn't read the record) |
| Menace mondiale | Gangs pay 15 % more (parcels and dark jobs; the fine, a multiple of the pay, follows) | `gangPay` 0.15 | `shady.gangPay` at the offer (dark job, quay proposal) or at loading (parcel of the pool) |
| Le passeur | Ships one step more discreet at port customs (not sea patrols) | `conceal` 1 | `shady.stepUp`, `cargoSteps`, see [11](11-grey-black-trade.md) |
| Briseur d'embargo | On the blacklist, one ship every 30 days may sail into a port closed to you (owner's pick 2026-12-20, « allows 1 boat per month to go to a port that is excluding you »: the misdeed usually comes with the blacklist, so the old six-month mark did nothing). Voyages only: a contract to a closed port is still refused. The pass is taken at departure (`company.closedPass`, ship log line); the Set sail error gives the next pass date | `passDays` 30 | `closedPassReady`, `closedPassAt` in `actions.planVoyage`, `launch` |
| Le marionnettiste | Under-the-table moves leak half as often | `leak` 0.5 | `leakK` in `warroom.warForecast` (`leak`), rolled at launch |
| Ennemi public numéro un | The shadow bank lends 60 % of your fleet instead of 40 % (owner's pick 2026-12-20) | `SHADOW_BANK` in `sim/core.js` | `fullShadowCredit` in `core.creditShare`, `shadow.shadowCreditFull` and `shadow.shadowLoan` (« Sans tache »'s +10 % included) for the warnings |
| Le fossoyeur | Every move it makes towards disorder on the order of the seas weighs 30 % more (owner's pick 2026-12-20, « it gives a 30% bonus on the order gauge to all your actions influencing the order gauge towards the disorder »; a dearer parry before) | `disorder` 0.3 | `disorderK` in `order.moveOrder` (negative moves with a company), so it also counts in that company's pull |

A move with a partner averages the two payers' leak factors. An honour pawned in the war room ([14](14-rivalry-takeovers.md),
`company.pawned`) loses its advantage for six months (`hasDeed`, `holdsRecord`, `holdsEvil`) and still counts for victories, image and the council. Nothing here was measured: the advantages wait for
the next full balance check.

## Victories (`VICTORY`)

| id | Name | Win when |
|---|---|---|
| domination | Seul maître à bord | « Racheter ou briser » (owner's pick 2026-12-19/20, replaced « Maître des mers », the seven seas of 2026-12-15 to 2026-12-19): every rival bought, broken or bankrupt (`dominationRivals`: every rival counts, blacklisted ones included since 2026-12-20), the winner at office level 3 (`TAKEOVER.minLevel` 2) or more, which buyouts and claims need anyway. No countdown |
| reputation | La plus respectée | reputation 100 with ≥ 5 deeds and level 3 (`repLevel` 2, owner's pick 2026-12-10: level 4 asked for 100 M$, the sole master's yardstick), then held 180 days at 100: fallen under 100, it has `repHoldGrace` (30) days to get back, or the countdown starts over (`repHold` {since, below}; owner's pick 2026-12-19 replacing the floor of 95: « go back to 100 in a defined limited time if he wants the streak to hold »). The days under 100 still count. **Two navy operations (`repNavy`) must also be won since the first countdown started** (owner's pick 2027-01-01, [10](10-world-events.md) « Pirates against the navy »): `company.repNavy` counts them (null before any countdown, so an operation finished before 100 does not count), a won one stays won even when the countdown starts over, and the six months over with one missing simply wait for it. The moral compass plays no part any more (from v0.110 to v0.116 only the days at 75 or more counted). The council's backing (« Le conseil vous soutient », [10](10-world-events.md)) counts the seat's reputation `COUNCIL.backBoost` (5) higher for the hold, never above 100; reaching 100 still needs the real score |
| legend | Compagnie légendaire | hold 5 of the 10 records at once (« Toutes les escales » and « Tout l'avenir à bord » count as two, `recordCount`: 12 points in all; the rule texts name both, `doublesNote` in `sim/honours.js`) (`legendCount`; records only: from v0.107 to v0.116 two deeds or misdeeds counted as one, twice at most, owner's notes below), then keep them 180 days (`legendHoldDays`, clock `legendHold`, restarts the day one is lost) **and do the three stunts drawn at the first countdown** (below, owner's pick 2026-12-28) |
| shadow | La flotte fantôme | owner's pick 2026-12-09 (« just waiting for 7 years, that's not real fun »): on the blacklist and « de la famille » (★4, `sim/mafia.js`) with a gang of each embargoed country (IR, VE, RU, KP; Russia from any of its cities; `familyIn`, owner's pick 2026-12-10, it replaced « a dark job per country »), and the order of the seas falls to `shadowOrder` 10, then holds there `shadowHoldDays` 180 days (owner's pick 2026-12-10: « leaves room for players to react, tension »; one world clock `state.shadowHold`, started when the gauge is at 10 or less with an eligible company, everyone warned, restarts when the gauge goes above 10 or nobody is eligible); at the end the winner is the eligible company with the biggest own pull on the gauge over the last `ORDER.pullMonths` 12 months (`pullOf` in `sim/order.js`, `shadowLead`). No ship count. |

- Progress (`victoryProgress`): `parts` are the steps shown on the victory page (domination: « Concurrents éliminés »,
  rivals out / rivals); `frac` (the ring, the 75 / 90 % alerts, every reader) is the road to that victory below (« How
  close to each victory »), capped at 99 % until `won`, shown rounded down (`roadPct`); `eta` the days left on its
  countdown while it runs, else `null`. Sole master's 75 % and 90 % alerts to the others say that one rival is left and
  how to stop him (weigh more than 1 / `TAKEOVER.size` (half) of his net worth, keep their debt under their credit limit, block his
  buyouts in the war room).

### Legend's stunts (`sim/stunts.js`, `STUNTS`, owner's pick 2026-12-28)

The Legend won early and had only to hold on; the owner: « the ones that are winning too fast need to be given more things to do », « ask the
legend player to perform specific stunts? ». NOT balance-tested.

The day a company's first legend countdown starts, three (`drawn`) of the four stunts are drawn for it, the same on a reload, and everyone
is told. The win comes once the six months are over AND the three are done; a stunt done stays done even if the countdown starts over, and
they can be done from the draw on, whether or not the countdown runs. A save already in its countdown gets its three the next day.

| Stunt | What to do | Read |
|---|---|---|
| La photo de famille 🎬 (`photo`) | 8 (`photo`) of your ships in the same port on the same day; a laid-up ship counts | at each arrival, and once a day (`stuntsCheck`) |
| Le soleil ne se couche jamais 🌊 (`soleil`) | the same day, a ship in a port of each of the six seas (`SIX_SEAS` in `sim/regions.js`: all but the Far North) | same |
| Le tour du monde sans canal 🧭 (`tour`) | one ship goes round the world and comes back to the port she left, without Suez or Panama (the Northern Sea Route is allowed), a cargo delivered at every stop | `ship.tour`: her stops and the degrees of longitude sailed (`tourArrived`, `tourUnload`); a canal, or a stop without a delivery, and it starts again from there; round once she is back with more than `turn` 180° behind her |
| La bagarre sur les quais ⚔ (`quai`) | one of your crews wins a brawl against a rival's ([09](09-sea-risks.md), its rules unchanged) | `fightWon`, from `brawlDaily` |

- None depends on a world event (owner: « isn't it a bit chasing random events though? »). For the fight, the page lists the ports where
  rival crews are docked, yours in blue, and lights them on the map; the rivals see on your card that you need one and where their crews lie
  with yours, and can try to avoid you.
- State: `company.stunts` (`{ t, list, done: { key: date } }`, plus `plan` and `world` for a computer player), `ship.tour`.
- On screen: `ui/stunts.js` (`stuntsBoard` in your own frame on the Legend page, a picture each, `ui/stuntart.js`; `stuntLine` on each rival's).

### Racheter ou briser (`sim/takeover.js`, owner's pick 2026-12-19/20)

The owner, 2026-12-19, after the seas: « I think we need to stop building sole master with holding the seas. it was a
good idea, but it's too complicated to understand, to make AI play around, and it proves to be unbalancable. I want to
revert to trying to build a player that will try to bankrupt or buy other players ». Option B « buy or break » (card),
then « Build b » with the shadow dismantle, then the shareholders' attempts and level 3 (2026-12-20). Not
balance-measured.

- **Two doors** ([14](14-rivalry-takeovers.md)): the buyout (weigh 2 times the target, 2.5 until 2026-12-24, an offer of +20 to +100 %, a
  3 % fee per try, the shareholders' vote a week later) and the claim (a rival in debt beyond its credit limit, filed by
  whoever spent the most against it in a year: 30 days to recover, then handed over without vote or fee for its net
  worth + 20 %, its debts taken on, −10 virtue). A bankruptcy counts too, including a company left with no ship and a
  debt over its limit for 30 days ([12](12-finance-bank.md), owner 2026-12-20: it used to stay in the game and block the win).
- **Attempts from the shareholders** ([12](12-finance-bank.md)): each offer or claim uses a buyout attempt, earned by a
  « rachats » promise kept at the end-of-June meeting (1 / 2 / 3 by tier), in place of that promise's extra ships, kept until used.
  Owner: « If you want to buy a company, you need to convince your board first, by delivering. »
- **When the rivals are too big or too dear**: once a year investors add half your worth to your size and pay what you lack for one takeover,
  within three months ([14](14-rivalry-takeovers.md), « Calling the investors », owner 2027-01-01). Not measured.
- **The war chest** (owner 2026-12-28): once a year a company in trouble can be bought at half its worth and broken up into money that only pays
  takeovers and counts in your size against a rival, never to protect you ([14](14-rivalry-takeovers.md) « The war chest »). Not measured.
- **Level 3** for both doors (`TAKEOVER.minLevel` 2, owner 2026-12-20: « We can remove level 5. Level 3 is enough. A
  player that will take buying attempts will sacrifice his growth. »).
- **Blacklisted rivals** count, can be bought or broken, and are dismantled, not absorbed: ships sold to the buyer,
  stamped ships turn pirate and hunt the buyer 120 days ([14](14-rivalry-takeovers.md)).
- **On screen** (one card per company since 2026-12-22): the 🚩 page lists the companies in race order, the ones that are out
  last with how (bought, broken, dismantled, bankrupt); each rival is a company for sale, in its own frame (`lotCard`, `ui/companylot.js`; what it shows and the
  offer window: [14](14-rivalry-takeovers.md)). The map has no sea tint any
  more (☰ → Affichage lost « Mers sur la carte »; `ui/seamap.js` and `ui/seaheld.js` removed).
- **Warnings** (rule 1, `ui/alerts.js`): a claim on you, your debt over your limit while the top spender could act, your
  debt past 85 % of your limit, your own claim, a pirate hunt; the takeover warnings as before.
- **Old saves**: the seas' state (`seaRulers`, `seaBlock`, `seaN`, `seaFunds`, `seaLevyBlock`, `company.seaPts`,
  `domHold`, `domTold`) is deleted on load and a golden deal kept for a sea holder opens to all (`fillDefaults`); a game
  whose sole master was counting down simply goes on under the new rule.

- The legend clock (`victoryDaily`, owner's pick 2026-12-06): it starts the day a company holds five records (`legendCount`)
  (`legendHold = { since, told }`) and restarts from zero the day it holds fewer; while an inquiry from the war room is
  open on a record it needs (« Contester un record », `legendFrozen`: fewer than five record places free of any inquiry left,
  `legendClear`) it waits (or does not start) until the proof is done (owner's picks 2026-12-20 and 2026-12-24: any record
  before, so a sixth and a seventh protected nothing). « Semer le doute » during the reputation hold makes it wait for 100 (`c.doubt`, no grace
  lost; ten on-time contracts give the trust back, [13](13-reputation.md)), and a gang star brought down by « Faire tomber un contact » makes the shadow clock wait until it is won back,
  with any two missions for that gang (`MAFIA.regain`, [11](11-grey-black-trade.md)) (`shadowFrozen`, `c.contactDebt`); the progress texts say « en attente ». rule 1 as for domination: a news item
  and a note to every human when it starts (the others: take one of its records by doing more than it, a collection excepted, or contest one),
  told again on loss, a restart within `VICTORY.retell` (90) days not announced twice (`legendTold`); the important notifications
  keep a line with the victory date while it runs (`ui/alerts.js`). The 75 % alert fires with the countdown's start and
  the 90 % one after about 3.6 months of holding (the last 25 points are the 180 days, `ROAD.last`).
- Every rival counts for sole master, blacklisted or not (since 2026-12-20; before, a clean leader skipped blacklisted
  rivals and won at once when the last clean one crossed the line, `crownedByBlacklist`, removed).
- Computer rivals: only conquerors buy, so they are the ones that walk the steps (a builder that outweighs everyone
  has no first buyout unless its moves ruined a rival). `aiWar` (`sim/warroom.js`) aims a non-leader computer's war room move
  at a rival with only the end of a victory left (`nearWins`): a leader one step from its clock is already a target ([14](14-rivalry-takeovers.md)).
- Shadow fleet (five parts): « Sur la liste noire », « De la famille (★4) » (countries at ★4 out of 4), « Cap moral »
  (the fall from `ORDER.rest` 60 to 10), « Tenue » (days of the hold out of 180) and « Traction sur 12 mois » (own pull / the strongest pull of another eligible company; 1 when
  ahead). Pull = what a company's own moves took off the gauge (`moveOrder` with its id, monthly buckets in
  `seaOrder.pull`, kept `pullMonths`); honest moves push the gauge up but never lower anyone's pull. The gauge already
  warns everyone at 40 and 25, the victory at 75 % and 90 %. The medal page (`shadowRoad` in `ui/roadlot.js`) shows each country as its chief's back
  room, with your star and the missions left; a click opens its gangs (`gangsCard` in `ui/victory.js`: one card per gang port, trust words, perks); the map lights the eight gang ports while it is open
  (`mapPorts` in `victoryPanel`).
- Alerts at 75 % and 90 % to every human (rule 1); domination's say how many months are held and left. Everyone sees
  everyone's progress on the four medal buttons of the control panel (`ui/rail.js`, `.vic-rail`, `data-victory`; 🚩 domination,
  🌟 reputation, 🏆 legend, 🗡 shadow; `updateVictoryRail` in `main.js`, once per game day): eight lamps around each
  medal, one for 12.5 %, the next one lighting little by little (`lamps` in `ui/railart.js`; halo at 75 %, breathing at 90 %) and a red dot when a rival reaches 75 % (beating at 90 %). A medal opens
  panel `victory` (`victoryPanel` in `ui/panel-victory.js`), one page per path (owner's pick 2026-12-22): the header and the race on top (« The victory pages » below), then domination →
  the companies (portraits, takeovers and claims; the war room moved to the Office's « QG stratégique » tab, owner's ask
  2026-12-21); reputation → nothing more (the deeds are in the race since 2027-01-01); legend → nothing more (the records and the stunts are in the race); shadow → the family's moves (the misdeeds are in the race). The family's moves are
  bought in the war room since 2026-12-26; the shadow page keeps one line on them (🔒 until `shadowReady`). The header of each of the four
  pages has the push button of its own tool (`toolKey`, [14](14-rivalry-takeovers.md) « For your own victory »).
- Victories can be switched off per game (`settings.victories`); the time limit decides otherwise
  (ranking by net worth). The first victory ends the game (`state.victoryClaimed`, `state.over`).

### The victory pages (`ui/victory.js`, `ui/victoryart.js`, owner's pick 2026-12-27)

His ask: « would it be possible to harmonize the look of those tabs? also, put the defining color of the victory on top no? maybe do
an effect so it's not just a plain color brick ». The four pages share everything but their colour (`data-vic`):

- **Header** (`victoryHead`; the panel's `banner` replaces its icon and name): the material of the medal, large and moving
  (`victoryArt`: flag cloth in the wind, gold-veined marble with a passing light, deep-sea swell, drifting shadows; 12 pictures a
  second, a still one with ☰ → Animations off), the medal, the name and the goal in one line (`SHORT`; the whole rule on hover).
  The medal is the icon's drawing (same shapes, same places) in metal and enamel (`victoryMedal` in `ui/victoryart.js`; owner's pick 2027-01-02): painted by
  `node tools/victory-medals/build.mjs` into `web/img/medals/`, one point per screen pixel (152 at 2560 × 1440, 114 at 1920 × 1080). The flat icon stays everywhere else
  (control panel, buttons, advisors): change a logo in `tools/icons/icons.mjs` and in `tools/victory-medals/medal.js`.
  The other proposal, a moving scene with the player's ships, was turned down: « it's showing too much about the ending ». Never
  show on these pages what the ending film shows.
- **Strip of the War room's console**: the push button of the page's own tool, what is counted on that road (`COUNT`: buyout
  attempts, deeds, records, countries won; then the war chest when there is one, or the stunts done) and your place in the race with your %.
- **The race** (`raceTab`). Motto, usual aim, level, ships, scores, net worth and every step are on hover of who runs the company (`whoTip`). A timed game says when it ends, on
  the title's line. A victory switched off keeps its page, greyed, without the race. Since 2027-01-01 the companies are in pictures (owner: « Could we use this as a starting base to work
  the other victory screens? », of the page to buy companies):
  - Sole Master (`saleList`): your card, then each rival as a company for sale ([14](14-rivalry-takeovers.md)).
  - Respect, Legend, Shadow (`roadList`, `ui/roadlot.js`): there you collect, you don't buy, so **your** harbour has the large picture and what the road asks hangs in it; each rival has a full row
    below, on the same columns, with its bar and its count in its ribbon. In colour: won. In grey: not yet, the colour rising from the bottom with the progress, and its % (never 100 % before it is won).
    Under your picture, lamps say what is missing, or one sentence once nothing is (a countdown, a wait).
  - **Respect** (`respectRoad`): the nine deeds for every company, your most advanced first. A click on a medal opens its card in your frame (`deedCard`: goal, progress, advantage), the nearest one at
    first; the nine cards no longer stand below. Moral credit and the worth of the honours are one line at the foot of your frame (`deedNotes`).
    « Gagnés seulement » under your picture (`wonOnly`; a plain interface switch, `toggle` in `ui/choice.js`) sends all the medals to the right: the missing ones leave the picture, the gold ones stay there, and a
    second click brings them back. Only your picture changes, the rivals keep their nine; no button with no medal or with all nine; the choice lasts until the game is closed.
    Before the countdown your frame shows the deeds and the reputation; once it runs, two lamps instead: the months held and the navy operations (`held`), also in the frame of a rival whose countdown runs.
    They stay under a warning (reputation fallen under 100). The console has no second counter for them.
  - **Legend** (`legendRoad`): like Respect, the ten trophies in one row, standing on your quay (`quayStone`, `ui/stuntart.js`; the harbour behind leaves water for them, `sea` of `quayView`), the nearest first: gold
    when you hold it, grey and coloured from the bottom up as you get closer (`recordReach`), with the logo of the rival who holds it. On the quay's wall, its name, its advantage, then ✓, your % in a framed
    bar (`capsule`), « pris » for a collection held by another for good, or « contesté » while its proof is asked; ×2 for the two that count double. The same toggle as Respect (`sliding`, `wonOnly`) slides the
    trophies you don't have off the quay. Rivals: the same ten columns on a plank, with their own %. A click opens the card in your frame (`recordCard`). The stunts are in your frame (`stuntsBoard`): one picture each that shows where you are (`ui/stuntart.js`: your fullest port, with the
    missing ships in white; a sun on each sea where you have a ship in port; your ship's real route on an old map; the two crews), then a few words and a framed bar, or the ports where rival crews are
    docked; the full rule on hover, a stamp with the date once done. Before the draw, the four possible ones.
  - **Shadow** (`shadowRoad`), a page by night whatever the look of the game (its own base colours, CSS `.victory-page[data-vic="shadow"]`): in place of the harbour, the back room of each of the four
    countries (`ui/gangrooms.js`), painted with its chief (`web/img/gangs/`, 245 × 245, one point per screen pixel at 2560 × 1440; `dos-*` from behind, `assis-*` seated, `assis-petit-*` seated in a rival's frame, 201 × 142: its own
    picture, so that the gesture shows there too; from behind, a rival's frame is cut closer in the same painting, `VIEW`).
    Until he is family the chief has his back to you, at his window, and each star lights the room (`LIGHT`; with none, you barely guess someone is there); at ✮4 he is seated and welcomes you the way his country does, with his gang's
    emblem on him: Iran a hand on the heart (the ship with a sabre for a sail on the wall), Venezuela open arms (the jaguar sun on his chain), Russia a raised glass (the silver wolf ring), North Korea a
    cup held in both hands (the snake's head at his cuff).
    The gang films keep their own drawn chiefs (`chief`, `ui/bigabroad.js`). On the table, what
    the next star asks, by kind (`nextStar`, `sim/closeness.js`: the city that knows you best; with no star, one parcel): parcels, envelopes (services), black crates (dark jobs), a briefcase (any), each with
    its number, in words on hover, and « 3 missions pour ✮3 » under it; a running vendetta reddens the room and is written. A click opens the country's gangs, the closest one at first. Under it the wanted poster (`poster`: portrait, infamy / 80, the blacklist's stamp), the
    small compass on its way to 10 (`stillCompass`; your pull on hover), the jobs left before the blacklist, and the secret file as a warning. Rivals: the same rooms and poster, smaller, with public infamy
    only (never their secret file). Then the misdeeds on a shelf like the Legend's (`misdeeds`): advantage, your %, and the logo of who holds it.
  - Small still pictures (the three stunts that don't move, the rooms, the compass) go through `stillPic` (`ui/stillpic.js`): painted once at the size of their frame, kept while the page redraws.
- **The net worth chart** (`worthChart`, `ui/worthchart.js`), under the Sole Master race: each line ends with its company and its worth, a company that is out stops on that day under the buyer's flag, the
  values of a day under the mouse. The sea rises to half of your worth (`TAKEOVER.size`, war chest included): under it, a company is small enough to buy. A storm front shows only when a rival nears the
  size to buy you (`TAKEOVER.warnAt`). The end-of-game results use it too, without sea or storm (`plain`).
- Section titles and bars take the victory's colour (`--vic-title`, `--vic-line`).

### After the end: « La une de la partie » (`ui/chronicle.js`, owner's ask 2026-12-20)

The end of a game is unchanged: the end film of the song plays first, then the results (ranking, net worth curve). The
results screen has one more button, « 📰 La une de la partie », next to « 🎬 Revoir le film »: it opens the special
edition of « Le Perroquet bourré » (same gothic title and parrot as the daily, 2026-12-23) about the player's company (the active one in a hot-seat game). The lead story is its
finish (its victory, first place, its place in words, bought out or bankrupt) over its office; under it, up to four dated
stories (first ship, a ship lost, the day it took the lead for good, its best voyage, a buyout won or fought off), its
deeds, records and misdeeds held with their dates, five figures (tonnes carried, ports served, best on-time streak,
boardings repelled, ships at the end), the final ranking and every company's net worth curve. It reads the company's
chronicle (`company.chron`, written by `chron` in `sim/core.js` at the first ship, a sinking, a new best voyage, a new
office and a buyout offer turned down), its weekly net worth (`history`) and the companies it bought (`absorbed`).
Cosmetic only: no rule reads the chronicle. A game saved before 0.059 starts its chronicle on load; the page then finds
the first ship and the sinkings in the fleet and the last 30 ships gone (`pastShips`), and the best voyage only if it is
still among a ship's last 20 trips.

## Advisors (owner's design 2026-12-07, `sim/advisors.js`, `ui/advisors.js`, `ui/advisorpage.js`)

Victory colours (owner's pick 2026-12-07, rail medals `.vic-btn`, medal drawings `vic_*` in `tools/icons/icons.mjs`,
advisors `data-vic`): domination red, reputation white (dark text; the ★ score stays gold), legend blue, shadow purple;
« le plus riche » (no victory, the time limit) green. Each colour has a flat texture and an outline (owner's picks
2026-12-07): domination flag cloth (fine weave, one soft fold), black iron outline; reputation marble, gold outline;
legend waves, greyed verdigris outline (owner's pick 2026-12-21: the lemon yellow « is not pretty », and every ring is a metal; bronze sat too close to the gold and the brown); shadow fleet shadows, silver outline; le plus riche banknote stacks, brown outline. The
textures are SVG tiles in `web/css/vic/`, set with the outline through CSS variables in `style.css` (`[data-vic]`,
`.vic-btn[data-victory]`: `--vic`, `--vic-bg`, `--vic-edge`, `--vic-line`, `--vic-ink`, `--vic-text`); the advisors'
medal rings show the texture as the progress fills (`--vic-rest` for the part to come), outlined. On the control panel the
enamel is dark until the medal's page is open, then lit from inside in the victory's colour (owner's pick 2026-12-23: `--hot`,
`--halo`, `--off` in `style.css`; respect, already white, gets a darker « off »). The
medal drawings take the outline as their metal rim and the texture on the enamel (`medal(dark, light, metal, tex)`,
`GOLD`, `VERDIGRIS`, `SILVER`, `IRON`, `TEX`). Flat shapes only (smooth icon style, COLR font: no gradient, no grain).

One guide per way to win, so a new player has a goal instead of just buying ships. **No gameplay bonus**: an
advisor walks the company along « La route » of its path, one small step at a time in the efficient order (owner's ask
2026-12-22: « they need to hold your hand so you do the right things in the right order to be efficient »), says what to
do now and why in about 15 words (18 at most, since 2026-12-24), gives at most one tip a month from the company's own numbers,
and never says the same thing twice in a game (« Never twice » below). Since 2026-12-28 he also coaches: he watches eighteen values and says one
sentence when one drifts (« What they watch »), cheers what goes well (« What they cheer »), and answers every « why » from his own library
(« The library »), opened by the words of the game in his sentences.
Each human company has its own; computer rivals have none. No random draw (seeds unchanged).

| id | Advisor | Path | Look (archetype, no real name, logo or flag) |
|---|---|---|---|
| petruta | Petruța Marinescu « DG » (the default advisor since 2026-12-21; owner's pick 2026-12-15, replaced Prince Zafir « l'Acheteur » on « Seul maître à bord »; « DG » from *Degetul*, the finger that moves the whole harbour; old saves move from `zafir` to `max`, the domination advisor since 2026-12-21, `fillDefaults`) | be the richest at the end, and stop the others winning first (owner's swap 2026-12-21: « Petruta as the general advisor, knowing more of everything ») | harbour master of Constanța (Mer Noire), about 40, Romanian, worked on every continent; portrait (owner's picks 2026-12-15: face drawn from reference photos, light-brown hair loose to the shoulders, red wool coat, black scarf, on the stone quay of her port with a moored hull and a tug far out near the horizon, at the scale of its distance (2026-12-15); repainted with the others on 2026-12-24, smooth chestnut hair, clear blue eyes, black gloves and a radio, `tools/portraits/`) and rail icon (`ADVISOR_ICONS.petruta`); a poker face (owner's ask 2026-12-22: « she is supposed to have poke face, and does not close her eyes so much »): level gaze, flat brows, mouth in a line, no teeth when she talks; on each « … » the mouth stays shut (`MOUTHS.petruta.silence` frames) and the eyes stay open, she blinks half as often as the others (`blink`), and « Bine » lifts one corner of the mouth (`praise`) |
| max | Max Mako « le Requin » (« Le plus riche » and the default advisor until 2026-12-21) | Seul maître à bord (owner's swap 2026-12-21: « the domination game is more about buying and shareholders ») | 80s broker, slicked blond hair, pinstripes, black tie with yellow stripes, brick phone |
| grace | Grace Hautecœur « la Grande Dame du Conseil » (member of the maritime council, owner's pick 2026-12-09) | La plus respectée | elegant speaker in the maritime council chamber, the council's world chart behind her (owner's pick B « la grande carte », no seal, no window, empty benches) |
| leo | Leo Kwan « le Blouson » | Compagnie légendaire | keynote CEO, black leather jacket, record chart and gold cup |
| viktor | Viktor Grom « l'Iceberg » | La flotte fantôme | cold heavyweight, blond flat-top, commando plate carrier (no uniform, no insignia) |

- **When:** Petruța, the default advisor since 2026-12-21, presents the guided first game from the first minute
  ([18](18-first-game.md): her portrait on every card, `guideFace`; once a victory is picked its advisor speaks). There, only
  her current stage and her monthly tip are said before the choice (`early`), and the choice comes with the first monthly letter
  (`goalAdvice`, owner's pick 2026-12-22; before, mid-July) in plain words (`pathPlain`, « Que voulez-vous devenir ? », owner's pick 2026-12-22). In any
  other game: after the first contract is cashed in (no payment left waiting, or 3 deliveries),
  the « Quelle victoire visez-vous ? » window opens (`pickAdvisor`), same without the tour. Victory first (owner's
  pick 2026-12-07, so players see that each advisor leads to one path): each card, outlined, opens on a textured band in the path colour
  with the victory's medal (the rail disc, `medal`), its name and its rule in one line (`pathRule`, numbers from
  `VICTORY`; Leo's is only « 5 records à tenir en même temps », owner's ask 2026-12-29: how long, the stunts and the records that count twice are on
  his page's goal and the medal), then « Votre guide » with the portrait, name, nickname and quote (italic serif like the game's other
  quotes); under the band, « Premier pas : » and the goal of the stage the company would start at with that advisor
  (below); buttons « Viser cette victoire », « Garder ce cap » on the current one (raised). Closing it keeps Petruța. Two
  boxes follow (2026-12-28: five blind players, no spoken line had said how to win): « Comment gagner » (`win`, numbers from `VICTORY`; its « Montrez-moi »
  opens the advisor's page), then the stage where the company starts. An advisor taken back who has nothing new to say opens the page instead. Old saves: the default advisor, a green dot, no window (`fillDefaults`); save format 11 (`STEPS[11]` in
  `sim/migrations.js`) swaps `max` and `petruta`, so a game in progress keeps the victory it aimed at and only the face
  changes (lines already in the log keep the face that said them); a game
  that already had an advisor (v0.030, or the four-stage roads before 0.100: a `route` without a `key`) hears its
  current stage once (`route: null`; stages already done are skipped). A game from before 0.111 has no list of what was said: see « Never twice ».
- **Change:** free once per calendar month of the game (`canChange`, `changed`; the first pick does not count); the
  card shows the next date (`nextChange`). Switching starts the new advisor's road at its first stage not done yet
  and skips its lines already earned, silently.
- **Where:** the « Conseil » button of the control panel (same shape as the other buttons, so it doesn't read as a
  fifth victory medal), with the advisor's portrait cut out of its background, a small disc of its victory at the face's right (`.rail-goal`,
  clear of the label and of the count badges' corner) and a green dot when it has something new (`unread`). It
  opens panel `advisor`, the advisor's page (« The advisor's page » below).
- **The talking box** (owner's pick: a talking portrait like old 16-bit flight-school instructors): cream, top
  border in the path colour (not the tour's navy), an « Objectif : <victoire> » pill (textured, outlined) under the name, then the line's
  title (« Étape 2 / 10 · … », a moment's name, « Ce mois-ci ») if any, the portrait animated while the text types (mouth by letter,
  blinks, one gesture each; `timeline`; the computer leaders too since 2026-12-22), 80 ms a frame, click = finish then close, closes by itself once read.
  Under the line, up to two answers (`asks`): « Pourquoi ? », « Comment faire ? » or
  « Comment gagner ? » open the library on the line's subject (`book`, `way`), « Montrez-moi » the screen (`go`); a cheer has one, « Et maintenant ? » (the next step's line typed in the
  same box, `then`, also when the box would close by itself; else the subject, or his page). Once the sentence is written, its words of the game become links (`ui/keywords.js`). A cheer shows his happy portrait
  of the Trident's night (`happyFace` in `ui/happyfaces.js`, in a loop while the box is there; the usual one until the file is loaded).
  It never pauses the game and waits behind windows and scenes (`blocked`). Owner's pick 2026-12-12 (« pop up on the
  left side, and talk over the opportunities. Not behind the ships »): it pops in on the left, over the opportunities
  column (left edge on the column's, top just under the « Opportunités (n) » button so the count stays readable, never
  down onto the ranking), slides in from the left (`.pop`) with two round notes going up
  (`play('advisor')` → `greeting` in `ui/sounds.js`; owner 2026-12-24: « i don't need the bell, let's pick another sound for when a
  character starts speaking », then the first of three), then half a second before the first word (`GREET_FRAMES`: « i meant between
  the notif sound and the text starting »); the cards of [18](18-first-game.md) have it too. No notes and no pause when a line follows
  the previous one within 1.5 s (`POP_QUIET_MS`). A character never speaks over another sound (« the bell keeps being interrupted by
  the following sounds »): the box, Petruța's card and the letter wait while a bell, a trust or virtue sound, a film's camera or the
  alert of an opportunity plays (`audio.busy`), those of the queue wait for the two notes, the words are silent under a sound that
  comes later, and the line stops while a window or a film is in front; full size (portrait 264) up to
  the open panel or the rail, smaller (portrait ×2) when room is short (`place`). Animations off: resting face, no
  slide, the whole text at once. Lines are kept in the advisor's log, not in the public newspaper.
- **A line has a life** (owner 2027-01-01, « Lines should have a TTL », after an AI player heard lines 7 to 54 game days late): a line waiting in the
  box's queue is dropped after `LINE_DAYS` (15) game days (`lapsed` in `ui/advisors.js`), advisors and computer leaders alike; an advisor's line stays in « Conseils
  passés », with the dot on his button. Two kinds are read again instead, when their turn comes (`now`): a warning (`watch` on the note, `warnedNow` in
  `sim/advisors.js`: today's figure and ship, or nothing if the value is back) and Grace's aid (today's ship and days, or nothing once the aid is gone). A question (`ask`)
  waits for its answer. Order (`nextLine`): what there is to do first, cheers last; a full queue (4) loses a cheer first. **A replaced advisor falls silent** (`replaced`): their
  waiting lines, the one on screen, their tip in a letter not shown yet; one who is there for their specialty (`role`) still speaks.
- **The telegraph** (owner's ask 2026-12-24: « the words write themselves, and we need a sound for this […] something video gamey
  from the 90s that is in the style of a telegraph »; heard first on Lucía, « if it works on her, it works on all »): while the
  words write themselves, in the box (advisors and computer leaders) and on the cards ([18](18-first-game.md)), each word taps its
  first letter in real Morse (the owner's choice of three, then « a bit too hard on the hit. we need something a bit softer when
  starting »): each sign swells in over 22 ms, no key click, no radio hiss (`telegraph` and `KEYING` in `ui/sounds.js`;
  `letterAt` in `ui/advisors.js` finds the letter). A word that starts while the last letter still sounds stays
  silent. No file; it follows the « effects » volume; none with Animations off, since nothing writes itself.
- **« Montrez-moi »** (owner's yes 2026-12-22, « hold your hand »): a small button under the line, and on the current
  stage's card, opens the screen the line talks about. The simulation gives a key (`go` on a stage, a tip, a moment, a War
  room hit; kept in the log so the line heard again has it too), `showMe` in `ui/advisors.js` opens it: `SCREENS` (broker,
  Office pages `results` / `finance` / `pact` / `war`, `advice` = the advisor's own page, medal pages `rank` / `deeds` / `records` / `misdeeds` / `gangs` /
  `shadow` / `compass` / `medals`, Reputation and its shippers `rep` / `clients`, `insure`, `fleet`, `markets`, `ports`), `aid` / `opps` / `tenders` (the first opportunity card of
  that kind you can serve, else a word saying there is none today), `informant` (the port page where one of your ships is docked), `trade` / `crew` / `yard` / `ship` (that tab of a ship of yours), `show` (the ship show's entries, the deeds page while they are closed), `contracts` / `sail` / `parcels` / `gangship` (a
  ship of yours at the quay, empty holds first, in a shady port first for the last two; none docked: the next one to arrive; `parcels` opens
  the « Offres discrètes » tab when the port has some, `gangship` the Contracts tab, where the gang's cards are),
  or `yard:<ship>`, `load:<ship>`, `ship:<ship>`, `port:<port>` (where an emergency aid loads), `aid:<port>` (the aid card of that port). It changes nothing in the game. No button on a line that names no screen.
  At the broker with nothing affordable, the list shows the cheapest ship and the sum still missing, credit included (`usedTab` in `ui/panel-broker.js`).
- **Rule 1, no doubling:** the official 75 % / 90 % warnings stay in `victory.js`. A stage finished on a step that
  already has a scene (office level, deed, record, blacklist) gets no victory line: the advisor only explains the next
  stage, after the scene (the box waits behind scenes).

### Each for their specialty, whoever you picked (`sim/specialty.js`; owner's ask 2026-12-31)

« It would be cool if every advisor is appearing for their specialty. » Each comes to every player at one moment of the game that is theirs; it
gives nothing more to the player who picked them, and « advisors shouldn't speak on every screen without having a good reason to ».

| Advisor | Moment | Where |
|---|---|---|
| Petruța | the guided first game ([18](18-first-game.md)); the Advanced crew training | [07](07-ships-crew-equipment.md) « Training » |
| Max | the price at arrival, paid | [06](06-trade-tenders-finance.md) « Max Mako's price call » |
| Grace | an emergency aid one of your ships can serve | [10](10-world-events.md) « Disasters and emergency aid » |
| Leo | the year's step at the ship show | [07](07-ships-crew-equipment.md) « Technology race » |
| Viktor | will this trip be stopped, paid; the Elite crew training | [11](11-grey-black-trade.md) « Viktor's paid call » |

In the talking box the pill then says why they are there (`role` on the line: « Conseil maritime », the training's name) instead of
« Objectif : … ».

### What they watch (`sim/advisorwatch.js`, `data/advisorwatch.js` `WARN`; owner's ask and pick 2026-12-28)

« The ai should have thresholds on multiple values that the players should hit, ans just warn once when they drift about them, by explaining how to come back. It should also be
multilayered. » Every day `watchDaily` reads these values (`WATCHES`; limits in `WATCH`). One sentence per drift: the first says the number and the danger and opens on
« Pourquoi ? »; the value must come back to the good side for `settle` (14) days before it counts again; the second sentence, another one, opens on « Comment faire ? »; from
the third on, not a word: the « Conseil » button lights up, and what drifts shows on his page (`watchList`). `apart` (20) days between two warnings, except the cash, the
debt and a rival close to winning; nothing before the end of the first month, nor before the goal is chosen.

| Value | Warns when | Counts as back when | Subject |
|---|---|---|---|
| Cash | under `cash.days` (30) days of last month's costs; below zero, or while the free credit pays (`dry`), « La caisse est vide » speaks instead | 60 days | `cash` |
| A rival close to winning | the official 75 %, then 90 %, of a victory | none is | `rival` |
| Debt | `debt.share` (70 %) of the credit limit | 50 % | `debt` |
| June promise | under `promise.pace` (75 %) of its pace, from a quarter of the year on; honours are counted one by one | on pace | `board` |
| Condition | a ship within `wear.over` (5) points of what a strict port accepts | none is | `wear` |
| Reputation | under `rep.low` (45), Grace 60, once it has been above | 10 points higher | `rep` |
| Late deliveries | `late.n` (2) in 90 days, Leo the first one | 10 on time in a row | `late` |
| Infamy | `infamy.at` (40), Viktor 60; once | – | `infamy` |
| Moral compass | under 45; Viktor: 5 points above its lowest | 10 points | `compass` |
| A ship that earns too little | the least cost-effective since purchase makes less than half of the fleet's median, or loses money (three ships owned six months or more); not while freight falls or the cash is gone | none does | `weak` |
| Empty trips | 30 % of the last 90 days, three trips and two empty ones at least; one-way ships left out; Viktor stops once blacklisted (his dark jobs are taken with empty holds) | 15 % | `empty` |
| Idle ship | docked `idle.days` (7) days with nothing to do | none is | `idle` |
| Fleet over the agreed number | more ships than the shareholders' limit | within it | `fleet` |
| Large fleet | past the free ships, once | – | `fleet` |
| Your records (Leo) | a rival within 10 % of one | 20 % | `records` |
| Your place (Max, Petruța) | a place lost for `rank.days` (14) days, unless the leader just ahead has said so itself (`toldPassed`, [16](16-ai.md)) | the place taken back | `rank` |
| The prey (Max) | your weight against it down by 0.2 times its worth in six months | as much back | `buyouts` |
| Freight | average down 5 % in 60 days | up 5 % | `freight` |
| No step | `goal.months` (6) months on the same count of steps done; the line names the step that drags on (`stuckOn` in `sim/advisorfacts.js`: the current one, or the last one passed without being done when the current one has just opened) | a step done | `win` |

A new advisor starts from today's values (`watchAnew`); what was said stays said. Saved: `advisor.watches`, `warned`.

### What they cheer (`sim/advisorcheer.js`, `data/advisorwatch.js` `PRAISE`; owner's ask 2026-12-28)

« are they commenting and praising the player when he's reaching a mile stone or in a good shapre to keep towards winning? » Title « Bravo ! », happy portrait, 25 words at most, once a game each, one a
day, never on the day of a warning; one that waits longer than `CHEER.keep` (15) days is dropped. Every cheer ends on what comes next (« Et maintenant ? »).

- **A step of the road done**: his word for that step (`step:<key>`), then the next step in the same box. A step done out of turn waits for a calm day.
  Max's steps from « Choisir sa proie » to « Racheter ou briser » also pass when a rival disappears without you: no cheer then (`earned` on the step; « Premier combat, première victoire ! » is for a rival you eliminated).
- **Moments** (`MOMENTS`): the last stretch (Max one rival left, Petruța first with `endMonths` (15) months to go, the others their countdown), half of it, clearly in front (from the second year: the
  lead asked of a rival in « En tête », or number one for Petruța), the first honour of his path, each office level, a kept June promise, 25 then 100 on-time deliveries in a row, reputation back, another warned value back (once), a War
  room move of yours that stopped a rival's countdown (the rival is named), the best year so far (1 January, from the second one, takeovers left out).
- **A cheer says what it is about** (owner, 2026-12-30, on Grace's « Votre parole est donnée ! »: « Without it linked to the shareholders, since she pops up, there's no
  way for the player to understand this is linked »): the box opens days after the deed, so the line names the deed first, the flavour comes after.
  He then read 83 lines beside a new version, one by one: 51 new ones kept (promises, deliveries on time, full holds, ship slots, countdowns stopped, most of Viktor's and Leo's steps), 32 old ones too
  (every office level, « à l'heure » the first time, Max's rivals down), and the title stays « Bravo ! » alone (he turned down « Bravo ! · Promesse signée »).
- What is already behind the player when the advisor is chosen, or in an older save, passes without a word (`passCheers`). Saved: `advisor.cheers`, `glad` (waiting), `struck`, `year`.

### The library (`ui/advisorbook.js`, `data/advisorbook.js`; owner's ask and pick 2026-12-28)

« Every advisor should have an encyclopedia on how to play the game, and advices tailored to their goals ( nobody expects Leo to advise to aim for "le juste" primarily) »; « We need to actually have an extended
library of advices for advisors. Its not supposed to be just a gimmick ». The second tab of his page: 41 subjects in six chapters (`CHAPTERS`, `SUBJECTS`), a red dot on the ones that drift today. A subject
page: in the bubble, what he thinks of it (`take`, 25 words at most, said like any line); the facts, the same for everyone except where the goal changes the rule (`win`, `countdown`); then his own way in
one to three moves (`way`), each with « Montrez-moi ». Every number comes from `bookNumbers` (`sim/advisorbook.js`): the knobs of the rules, and today's figures of the company; a fact with
nothing to say today is hidden (null). Nothing is typed twice: a rule that changes changes the page.

- **Key words** (`data/advisorwords.js`, `linkWords` in `ui/keywords.js`): in his bubble, his box, the facts and the moves, each word of the game (win, trust, freight, parcels, pirates…) opens its subject, once per
  sentence, never the subject already open. The sentence is translated whole before it is cut (`shownText`), its element is `data-no-tr`.
- `app.open('advisor', '<subject>')` opens a subject; a click on a tab leaves it.
- A new subject: an entry in `SUBJECTS` (a take and a way for each of the five), its words in both languages of `KEYWORDS`, its English; `node tools/advisor-lines.mjs` counts the words, looks for French left and holes.

### Beginner tips, asked every January (`sim/wheels.js`; owner's ask 2026-12-30)

« ideally, we should ask every year if the player wants more simple tips about the game after year 1 », « the advisor should ask in his own style if the player still need training wheels ». The first year does
not change. Then, each January from the 8th (`ASK_FROM`: the 1st already has the ship show and the year's letter), on a day when he said nothing else (`askWheels` in `sim/advisors.js`), the advisor asks in his
talking box, in his own words (`wheels1` the first year, `wheels2` the next ones, `wheels3` once he has asked before; `data/advisorlines.js`). The box waits 30 seconds (`ASK_MS` in `ui/advisors.js`) and its
two buttons answer (`answerWheels`):

- **« Oui, encore un an »**: a simple tip at once, then one on the 1st of each month that has no more useful tip, until 31 December. They are the first move of his library page on 19 subjects (`LESSONS`), in
  the order they serve, each said once a game, with « Pourquoi ? » and « Montrez-moi ». When none is left, he stops asking.
- **« Non, j'ai compris »**: the beginner steps not done yet (on time, not empty, fill the places: `STEPS`) leave the road of every advisor (`withoutWheels`), and he never asks again. Viktor keeps « De vieux petits
  cargos »: it is his method, not a lesson.
- **No answer**: nothing changes, and he asks again the next January (three times at most each).

The foot of his page keeps the switch « Conseils de débutant : Oui / Non » after the first year, so a no can be taken back. State: `advisor.wheels` { `year`, `on` }, null in an older save. No game rule depends on it.

### The advisor's page (`ui/advisorpage.js`, owner's pick 2026-12-28, « B: the sea chart »)

His ask: « odnt you think they need a bit of UI love? they are kind of not really helpfull in their current structure ». The old page put
a catchphrase in the biggest type, hid the advice behind a click on the portrait, and most steps were names that could not be opened.
From top to bottom:

- **He speaks** (`speaker`, given to the panel as `banner`, kept from one refresh to the next): the moving material of his victory
  (`victoryArt`, with stacks of banknotes for « Le plus riche »), his portrait, his name, and in the bubble the current step's line,
  written word by word with the moving mouth the first time (`cardSays`; a line the talking box has already said is shown at once),
  again on a click on the portrait. The portrait is the whole picture with its own backdrop, no frame, up to the edges, and moves as in
  the talking box (`wideFace` in `ui/portraits.js`; owner's pick 2026-12-30, « whole picture, no frame », instead of a person cut out
  of the background, which nobody had asked for): always the fine drawing of the style the player picked, except « Anime, gros pixels ».
- **The steel strip**: the victory (whole rule on hover, a click opens its page), the course word (`A.course`), and what is still
  missing to win (`NEED`: two or three numbers; the countdown replaces the reputation once it runs).
- **Two tabs**: « La route » (the chart and what follows) and « La bibliothèque » (« The library » above). The top and the strip stay.
- **The sea chart** (`ui/seachart.js`): the road as a painted chart, a buoy per step: its number, ✓ once done, a ring that fills when the
  step counts something, larger with a gold halo for the current one; a solid line to the current step, dots after; one of the company's
  ships next to it; the medal at the end. The buoys find their places for any number of steps (`plan`: three rows, the medal at the end
  of the third) and the land is drawn around their route, once per number of steps. A panel made narrow by hand keeps only the names of
  the current step and of the one shown.
- **The step shown** (`stepCard`): the current one, or the one whose buoy the player clicks (until the page closes): goal, « how it
  works », progress, and « Vos chances aujourd'hui ».
- **« Vos chances aujourd'hui »** (`ui/chances.js`): what the game offers today for that step, three rows at most, each with the ship that
  can do it, what it brings and a button that goes there. `STEPS` gives each step its finders: contracts the ships deliver on time
  (`contractOffers`; a ship at sea counts from its arrival; no embargoed port, except for Viktor), opportunity cards (`openCards`), the
  broker or, with no free place, the two smallest ships and what each would sell for (`SMALL`; the player picks which one goes), the shareholders' meeting, the nearest deeds and records, the rivals within reach, payments to collect, routes where guards
  repel pirates (both chances shown), parcels, dark jobs, favours, what each country's gang still asks for. When the current step has
  fewer than three, `ALSO` adds what serves the same victory and does not last. Nothing: one sentence says where the chance will come
  from (`NONE`). The same calculations as the screens the buttons open: nothing is promised, no rule changes.
  The monthly tip is left out of these rows when it only says the current step again (the bubble says it) or names the leader already in the red row (`freshTip`).
- **Only when there is something to say**, as rows of the same list: the rival about to win and how to slow it down (`warnings`; « Le plus
  riche » also names those at 75 %, `blockHow`), up to two values that drift with « Pourquoi ? » (`driftRows`), and this month's tip.
- **Foot**: past advice (folded; « En savoir plus » opens the subject of a warning or a cheer; a former advisor's lines carry their name), the beginner tips' switch after the first year (above), the next free change, « Changer de conseiller ».

**A new step** (`stage(…)` in `sim/advisors.js`) works on its own: its buoy, its goal, its line. To make it useful, give it `count: () =>
[done, needed]` (its ring and « 2 / 5 »), and a line in `STEPS` (`ui/chances.js`) under its key with what to look for.

### The road

« La route » (owner's pick 2026-12-08, after « 16 cargo ships in the first month reads like a shopping list »; rebuilt
2026-12-22, owner: « they need to be short, and explain how some things work in the game, especially core things on some
victory paths » and « hold your hand so you do the right things in the right order »; `routeOf`, `advisorRoute`): 8 to
13 small steps per advisor. The first ones are the same basics for everyone (`basicsOf`: on time = trust, laden
both ways, no empty ship place, the June promise; « Le plus riche » adds trading up), said in each voice; then the path's
own mechanics in the order that pays. Each stage (`stage(…)`) has a name, a goal, the spoken line (`say`, 18 words at
most: what to do, then why; « What they say » below), « Comment ça marche » (`how`, 40 words at most, neutral: the rule and where it shows), a
progress line, a done test and the screen of « Montrez-moi » (`go`). Never « buy N ships »; no number typed that a knob
holds.

How it moves (`routeDaily`, once a day): a stage done gets his word of praise and opens the next one not done yet, said in the same box. A stage done is
done for good, whoever the advisor is (`advisor.steps`), and one done ahead of its turn gets its praise on a calm day. A stage that
waits for luck, a date or growth lets the next one through after `ADVISE.wait` months (`habit` 0.1: a way of playing to start on day one; `luck` 1, `basic` 3, `grow` 6), never
within `quietDays` (20) of another line nor on the 1st; its buoy keeps its number on the chart and is ticked when it
comes. A stage with a `moment` (the June meeting, `juneFrom` 1 month ahead, `juneFromGrace` 3; the ship
show's entries open; a shipper has just cheated; an aid call one of your ships can serve; half the infamy of the blacklist, `listFrom`; buyout attempts granted) is
said only while that moment lasts, even passed, the furthest one first; it waits for the calm (`quietDays`) unless it is played today (`now`). When the game changes what the
current stage asks (freight falls, the prey is within reach), the new line is said once, in the calm. `advisor.route = { key, since, mark }`: the stage, when it
opened, what was noted at opening (the size of each ship, `fleetMark`, for « Échanger pour plus gros »; a save from before v0.115 noted the smallest one only and still counts with it); `advisor.seen`: the on-time streak and
embargo value read the day before (`offRoad`). The
last stage is the victory itself. On screen: « The advisor's page » above.

| Advisor | Stages (what finishes each) |
|---|---|
| Petruța (« Le plus riche ») | 1 À l'heure (`ADVISE.onTime` (3) deliveries on time in a row; the line changes when the last one was late) · 2 Plein à l'aller et au retour (`loadedRun` (3) laden voyages in a row, empty returns of one-way ships left out, `loadedRun()`) · 3 Remplir ses places (as many ships as the shareholders' limit) · 4 La promesse de juin (a first promise signed) · 5 Échanger pour plus gros (any ship of the fleet noted at opening gone and one bigger than it bought since, `tradedUp`, or level 3; the player picks which one, no ship is named) · 6 Plus gros, pas plus nombreux (level `growTo` + 1 = 4; past `FLEET.free` ships each one more costs) · 7 Les honneurs valent de l'argent (one deed, record or misdeed held; image `IMAGE`) · 8 Freiner celui qui mène (number one at the deadline; War room moves; no stage 8 alone or with every victory off) |
| Max (« Seul maître à bord ») | 1 to 4 the basics · 5 Grossir jusqu'aux rachats (level `TAKEOVER.minLevel` + 1 = 3) · 6 Choisir sa proie (weigh `TAKEOVER.size` times a rival; the prey: the one he can break, else the closest within reach whose shareholders could sell, else the closest) · 7 Le vote et le prix (its shareholders could say yes, `takeoverOdds` at the top offer ≥ `TAKEOVER.aiOddsMin`, and the price at an even chance is in cash, debts deducted; else: sow doubt, or break it when it lives on infamy, or save; with no attempt in hand, none of that: he gives the date of the first possible offer, `buysFrom`, and says to make the money work until then, `voteWait`) · 8 Promettre des rachats (a « rachats » promise signed or attempts granted; the attempts come at the June meeting AFTER the promise is kept, so the prey is « near » from `PACT.aiSight` of the size rule; with nobody near he says to promise ships instead) · 9 Le trésor de guerre (a war chest, or a rival out; another line the day a company in trouble is for sale while he has an attempt) · 10 L'offre (one rival out; level missing, attempts missing, or ready with the odds per 10 %) · 11 Racheter ou briser (two out; the claim; with no attempt and none promised, promise takeovers again, with the date, `again`) · 12 Garder sa porte (all of them; your own debt). Before 2026-12-24 he asked for the buyout promise before choosing a prey: 12 of 22 yearly periods with attempts had no offer (records of `run-bundle-33b972a`) |
| Grace | 1 Les mains propres (the deeds « Le Juste » and « Mers propres »: two years of conduct each, so it is said on day one and stays in progress while the next ones open) · 2 À l'heure · 3 Plein à l'aller et au retour · 4 Remplir ses places · 5 La promesse de juin (a reputation of `PACT.repHigh` adds a ship place) · 6 Dénoncer les tricheurs (all `HONOURS.denounce` (14) shippers denounced, one before 2026-12-27; said the day one cheats) · 7 Répondre à un appel à l'aide (one emergency aid delivered; an open call that one of your ships can load and deliver in time (`aidCall`, same sorting as the opportunity card) is said the same day, once, and « Montrez-moi » opens the port it loads in). Replaced « Laisser les ☣ » on 2026-12-24: six respect wins out of six held « Main tendue », one « Mers propres » · 8 Le salon naval (a ship entered) · 9 De plus gros navires (level `VICTORY.repLevel` + 1; crews that learn) · 10 Repousser les pirates (the « Corsaire » deed: armed guards ticked in Appareiller; the attacks on a convoy do not count) · 11 Une année sans tache (the « Sans tache » deed) · 12 Les cinq hauts faits (progress names the closest; « Comment ça marche » holds the council seat) · 13 Aider la marine (`VICTORY.repNavy` 2 operations, which count once the countdown runs: before, she says to reach 100 and the level first, `navyWait`; then the navy's call, or « Appeler la marine » in the War room) · 14 Tenir 100 (the press office against smears) |
| Leo | 1 Jamais en retard (`onTimeLeo` (5) in a row: that record counts from day one) · 2 Plein à l'aller et au retour · 3 Lancer les collections (`chase` (5) ports and 5 goods: a collection stays with the first to complete it) · 4 Un nouveau port (`ports` (10) seen) · 5 Une nouvelle marchandise (`goods` (8) carried) · 6 Les appels d'offres (`cities` (5) tenders won, on the way to the `HONOURS.cities` (20) of « L'ami des villes »; « Montrez-moi » unfolds the Opportunities on the tender you can serve, `showOpp`, else the records) · 7 Un de chaque (`families` (4) ship families) · 8 La promesse de juin · 9 Une grande flotte (level `growToLeo` + 1 = 5) · 10 Le grand voyage (« Le coup de l'année »; the bar is the record to beat, or `HONOURS.coup`) · 11 Le plus petit écart (`VICTORY.legendRecords` at once) · 12 Les exploits (the three stunts; he names the one closest to done, the fight last) · 13 Les garder (the hold; defend the record with the closest runner-up). A collection another company holds is skipped (`gone`). The big voyage came first before 2026-12-24: none of the eight legend leaders had it first (`run-bundle-33b972a`) |
| Viktor | 1 À l'heure · 2 Les colis (✮2 with a gang: `MAFIA.ladder[1].parcel` (2) parcels out of one city; from a shadow home, that many delivered) · 3 De vieux petits cargos (ship places filled) · 4 La promesse de juin · 5 Les services (✮3) · 6 La première affaire noire (one delivered) · 7 Avant la liste noire (blacklisted; said ahead: twelve dark jobs for four ✮4 pass `BLACKLIST.infamy` before the fourth, so he prepares it) · 8 Les autres pays (✮3 in the four countries) · 9 Les quatrièmes étoiles (✮4 in the four, blacklisted) · 10 Appeler la famille (one of the three moves of `sim/family.js` bought in the War room: they stop what lifts the compass; the cheapest price to save when the cash is short) · 11 Tenir le désordre (the order of the seas at `VICTORY.shadowOrder`; supplying the pirates takes 8 points off at once) |

Moments (`momentsOf`, spoken once; `again` = the moment re-arms when it is lost, its line does not come back), for what neither the
road, the watched values nor the cheers already say: Petruța (« Le plus riche ») behind with 15 months to go in a time-limited game (how much is missing); Grace
« La marine vous appelle » the day the navy calls, with the date (`navyCall`; the call waits only `NAVY.answer` days, and before 0.111 it was a tip of the 1st), « Le Conseil vous donne sa voix » the first time the council waits for the player's measure and advises each of the four answers (`councilWaits`, yearly or emergency; `councilAdvice`: a rival that pulled the order down `ADVISE.pullMin` (1) point or more in 12 months → « Chasse aux trafics »; else the rival closest to a victory with a third of its fleet under the inspection threshold → « Inspections dans tous les ports »; else half the player's laden voyages of the last 6 months in useful goods, `ADVISE.charterShare` → « Charte des cargaisons propres »; else the three in one line; the player still picks); Leo a record lost
and how to take it back (`recs`); Viktor « Sur la liste » `ADVISE.listedDays` (7) days after the blacklist scene (an informant can point customs at your dark cargo, moves under the table against a blacklisted company never leak: discreet small old cargo ships, and the war room's « Sûreté »), once when another eligible shadow company pulls harder than you (« Un autre tire plus fort »), and « Le gros coup » once, when a
big job is ready (`bigReady` in `sim/bigjob.js`; [11](11-grey-black-trade.md)).

Hit by a War room move (owner's yes 2026-12-22, `warHits`, `hitLine`): the day a rival's move lands on the company, its
advisor says the fastest answer and what the move stops (`SHARED.hit`), then its own few words (`hit`), title « QG stratégique », « Montrez-moi »
on the screen of the answer (`HIT_GO`); the alert banner says who and how much. Once per kind of hit (`advisor.hit`, the last
move read), nothing when a defence stopped it; the alert banner still names every hit.

**Never twice** (owner, 2026-12-28: « remove any fucking repetition. There's nothing more bothering nowadays than hearing an advisor giving the same advice over and
over again. They need to find something else to say »). A spoken line is `{ key, text }`. The key names the advice, not the ship, port or rival in it, so « repair
the X » is not said again about the Y. `advisor.heard` keeps every key said in this game (`max:worn`; a bare key for the ones all five say the same way, `EVERYONE`: the cash is gone,
the empty return, the ship that loses money), `SAME` gives one key to two wordings of one advice. `speak` is the only door to the talking box: it says nothing if the key is
known or if the same sentence is still in the log. `hear` marks a line read on the advisor's page. When nothing new applies, the advisor is silent; what is still true
stays readable on the page and in the past advice. Gone with it: every reminder and every « at most every N months » (`remindMonths`, `remindLast`, `yieldEvery`,
`fallEvery`, `offDays`, `denounceEvery`, `againDays`, `leadEvery`, `COURSE.say`) and the fields that dated them (`said`, `cues`, `gangs`, `bigSaid`, `lead`, `route.t`,
`route.mood`). The warnings follow the same rule (`watch:<value>:<0 or 1>`), and a tip that says what a warning says shares its key (`SAME`). A game from before 0.111 gets `heard` from what it knew (`fillDefaults`), and its log for the rest. A new line needs a key of its own, or a place in `SAME`.

**What they say** (`data/advisorlines.js`, since 2026-12-24: one page per character, its sheet above it; the rules, steps and
« Comment ça marche » stay in `sim/advisors.js`). The owner's rule, quoted in the notes at the end of this file: helping the player do
the next right move comes first, flavour is added on top. So for every line:

- the move first, then the reason, about 15 words, `WORDS` (18) at most, in French and in English (the owner's own words pass before the limit: `HIS`, `HIS_TAIL` in the tool). `node
  tools/advisor-lines.mjs` counts every line, assembled as the game assembles it (part of `npm test` and of the CI; add an id or
  `tous` to print the lines);
- flavour is optional, after the move, five words at most, never a story about their life; the advice stands without it;
- it adds something by being said (owner, 2026-12-30): it names the thing (the record, the country, the step) and gives the sum or the gap of the day, from
  `sim/advisorfacts.js` (`nearHonour`, `assetsLeft`, `landsLeft`, `stuckOn`, `lagFacts`). A number that would not be true today is null, and the line is said without it. Refusing to say more
  counts too (« Je n'ai rien à ajouter »);
- whole sentences with a verb, tied to what was just said, no two-word punchline (owner, 2027-01-01, on a first try: « the syntax is super weird. nominal sentences without context sound reall yAI »).
  A line he rewrites in one language is matched in the other (« pleae try as well to adjust the french version to the ones i modify in english and vice versa »);
- never the name of the ship to sell, nor « votre plus petit navire »: « un petit navire », the player picks;
- they are the stars of the game and the player's coaches (owner, 2026-12-28: « these guys are supposed to be the super stars of the game in the lore, and coaches »): each knows he is famous and talks to a champion in
  training. Big moments get room, `PRAISE_WORDS` (25): how you win (`win`), a cheer, what he thinks of a subject;
- never a gender for the captain in French (the player picks theirs);
- the character is in the tone and in what each one looks at first (table below); a risk is said before the decision (rule 1);
- never a loan or a purchase while the cash is gone or freight falls, an impossible move without what is missing, « buy N ships », a
  colour or a screen that has changed since.

| Advisor | Looks first at | Tone | Never |
|---|---|---|---|
| Petruța | cash, debt, freight | few words, one silence « … », no exclamation mark; « Bine » is her highest praise, kept for number one | « borrow » while freight falls, a joke |
| Max | who is weak, and what it costs | « capitaine », exclamation marks, money | a push without its price, a lesson in morals |
| Grace | virtue, crews, who needs help | warm, always with the next good deed | a smuggling tip (her own `fall`), a rumour under the table (her own `block`), a real loss made light of |
| Leo | the records: who holds them, how far | sure of himself; he sees the film they will make about **you** (crowd, villain, suspense) and likes machines; rarely about himself (owner, 2027-01-01) | a story, a virtue lesson, a joke on lost trust or virtue |
| Viktor | the risk of being caught, then the stars | cold, dry, mocking, no exclamation mark | a dark job without its risk, its goods, pay, port or date |

A line is a text or a function of the names and numbers of the moment. What all five say with the same facts is in `SHARED` (what to
do about a falling score `fall` / `fallUp`, how to slow the leader `block` / `blockEarly`, a War room hit `hit`, the lagging part of the shadow fleet `lag`, « finish this step first » `lagStep`); each
adds its own end (`lossTrust`, `lead`, `hit`, `far`; Leo has a second one, `hitHold`, when the move stops your countdown). An advisor's own `fall` text replaces the shared one for that cause; a function there is the whole
line, with `n` (the points that cause took) and `net` (the month's whole fall). Far behind a leader, each has a whole line of their own for the part of the victory that lags (`lag` on their page, numbers from `lagFacts`). Numbers written as words in a few of Viktor's lines (« deux services et un
colis », « trois affaires », « quatre pays ») follow `MAFIA.ladder` and `DARK_FLAGS` (`sim/mafia.js`), and his stage goals name the
four embargoed countries: rewrite them if those change. Old lines stay in `i18n/en.js`: the log of a saved game still shows them.

**Money before « buy »** (owner's pick 2026-12-24, `moneyMood`, `buying`): a stage that makes the player buy (`buying`: ship places,
trading up, a level, ship families) is said three ways, each once: the normal line; « pay cash, not credit » when the average freight rate is
`WATCH.freight.fall` (5 %) under the one of `WATCH.freight.days` (60) days before (`state.marketHistory`, the curves of the Markets page, so
nothing the player cannot see; true 10 to 33 % of the time on the 28 saves of `tests/saves`); « buy nothing » when the cash is below zero or lives on credit (`dry` in `sim/core.js`). « Fill your places » always adds to keep
enough for fuel and repairs (2026-12-28: four blind players out of five were below zero by the end of May), and the broker's cards say what is left after buying (`purchase` in `ui/shipbuy.js`). The warning on the least cost-effective ship waits too.

**The cash is gone** (`brokeLine`, title « La caisse est vide », owner's pick 2026-12-24): the day the cash goes below zero, whether the free credit pays or not (`dry`, [12](12-finance-bank.md)), whatever the advisor
and also before the choice in a guided first game: a laden ship stuck at the quay → send it off more slowly, within the deadline; an empty one → a
short contract where a ship already waits; all at sea → buy nothing before the next delivery (what it costs a year: `loanRate`, or `BANK.overdraft` once no credit is left). Once per
game; the alert on low cash (`BANK.lowCash`) stays.

**Off the road** (`offRoad`, title « Hors de la route », owner's pick 2026-12-24): said the same day, once, with what brings the player back.
Petruța: a ship bought with a debt of `creditShare` (half) of its price or more while freight falls. Max: from April to the end of May (`attemptFrom`), a buyout attempt
still unused while a rival can be bought today (`canTakeover`; attempts no longer expire since v0.104). Grace: an embargo deal, a grey deal (« Le Juste » restarts its two years). Each once per game (Leo's broken streak is a late delivery, a watched value). Viktor: a first ship with a sealed
transponder, once per game. Viktor also says once per game that a customs officer now knows the company, and that one refused its money
(`viktorCustoms`, title « La douane se souvient », `sim/bribe.js`), and that the gangs' shell companies sign honest sales, once
reputation is under 40 and a silver star makes up for it (end of `viktorDark`, title « Les sociétés-écrans »,
[11](11-grey-black-trade.md)).

Monthly tip (on the 1st, from the end of the first month, `ADVISE.tipFrom` (1, was 3 before the tips said what to do),
only when a check fires, the most useful one never said yet (`tipOf`), not with the very first letter, and none when the advisor spoke in
the last `ADVISE.quietDays` (20) days (`spokeLately`), except Max's debt and claim (`now`); each says what to do and why,
with « Montrez-moi »): first Max's debt or claim, or Viktor's parcel waiting beside a docked ship (`soon`); then why trust or virtue fell (owner's rule 2026-12-13, « not saying "improve your virtue" but rather telling them why it's going down and how it can go up »; never from Viktor): it reads last month's causes (`company.standingLast`, the same log as the Office's standing report), takes the score that lost at least `ADVISE.fallMin` (2) points net, names the cause that cost the most (the slow drifts « conduite propre » and « on oublie » are left out, « retour vers votre cible » kept: it is what lowers trust when rivals deliver better), says what to do about that cause (`SHARED.fall`, Grace's own `fall` for the grey ones, or how the score goes back up, `SHARED.fallUp`), then the points lost and the cause (`lossTrust`, `lossVirtue`; `fallText`), each cause once (`fall:<cause>`); then one per path: « Le plus riche » (Petruța), cash over 20 %
of net worth with no debt (one more ship; from `FLEET.free` ships, sell a small one and buy a bigger one); « Seul maître à bord » (Max), a company in trouble you can buy today (`distress`), your own debt past `BREAK.watch` (85 %) of your credit limit while a rival has spent against you (`ownDebt`:
pay back before it can break you), else, with a rival over its limit and no attempt in hand, the date a claim opens and « Gardez vos coups » (`breakWait`: a claim uses an attempt, like an offer), else a rival over its limit whose top spender is you (`breakNow`: the claim, in 🚩 →
Classement), else one whose top spender is someone else (`breakRace`: outspend them by hitting its business in the war room), else, with an attempt in hand, nothing to buy today and a rival the investors' money would bring within reach (`invest`); Grace, the order of the seas under `ORDER.low[0]` (40) (→ emergency aid, a cheating shipper denounced, a port's informant to point customs at a rival's dark cargo; the higher the order, the more premium contracts and the fewer pirates), else oil loaded in the last month (→ useful goods), else the navy's cargoes promised (`navyNow`, with the deadline), or, while her countdown runs and an operation is missing, the tool that calls it (`navy`); Leo, while his countdown runs, the stunt closest to done (`stunt-…`); a record you have reopened (`reopenNow`), else a rival within 10 % of one of your (numbered)
records, else a record you could reopen and prove first at your own pace (`reopen`); these tools of the war room ([14](14-rivalry-takeovers.md)) are suggested once each, the two paid 5 % of your value only with `ADVISE.toolCash` (3) times their price in cash; Viktor, the pirates to supply (`supply`, when a ✮4 gang can load today and the compass is above 10), a family move he can buy (`familyNow`, with `ADVISE.familyCash` (1.5) times its price in cash; the bought council only when it has a measure to reject, `councilAhead`), else a ship of yours docked in a shady port, or arriving there within `ADVISE.parcelDays` (10) days, with
no parcel aboard while parcels wait there → the best pay, read the search risk, then decide.

Empty trips, the ship that earns too little and the worn ship were tips until 2026-12-28; they are watched values now, with the same measures:

- a voyage with a hidden parcel counts as laden (trip flag `colis`), also for the stage « Plein à l'aller et au retour » (owner's ask 2026-12-13);
- the empty returns of one-way ships are left out of both, since their contracts already pay the way back: tankers, chemical tankers, gas carriers, reefers and car carriers, every hold at `BALLAST_HOLD` ≥
  `WATCH.oneWay` (1.3), `oneWay`; their laden trips still count. Owner, the same day: « make sure the player understands he's not doing something stupid: depending on your ship mix, it can be normal »: the
  stage's « Comment ça marche » says which ships come back empty and why, and the first time a one-way ship sails empty (`activityOf` 'lest') the advisor says once per game why that is fine (title « Retour à vide »);
- « Rentabilité » (owner's ask 2026-12-09, a 6-month loss accused ships on long routes just before their freight was booked) = result since purchase, trade cargo on board at cost, per year, against the price paid
  (`shipYield` in `sim/core.js`, the same figure as Office › Results › By ship). The monthly letter has its own line for a ship that loses money, once too.

Viktor's gang lines (owner's ask 2026-12-08: « I still do not understand as a player when a big dark job is going to
get me offered »; in v0.036 he named every job a trusting gang posted, which came to about 39 lines a year with three
gangs; reworked 2026-12-10, owner's words: « he keeps pinging people like a broken record about contracts. He can tell
you you can get dark contracts at a given city because you earned their trust, but that's it. Players will need to go
there to see if there's contracts »: `viktorDark` in `sim/advisors.js`, title « Affaires noires », outside the monthly
tip, only with Viktor picked). Since 0.037 (stars): one line per star (`starSay`), the highest one only, in the calm: ★2 « activate
your contacts, they will have favours to ask », ★3 « their dark jobs wait for you at the quay », ★4 « nobody will search your
ships there » (at a shadow home, ★2 has its own words). Never a job, its goods, pay, destination or deadline. Nothing while the Mafia holds a vendetta in
that country (`vendettaOf`: no offer comes there). The stages « Les services » (✮2) and « La première
affaire noire » (✮3) give the same advice as the star's own line: whichever comes first is the only one said (`SAME`). When the sanctions lift on Iran and Venezuela is announced (`state.embargo.next`, `EMBARGO_LIFT`): the gangs
and their boards stay, only sanctioned cargo stops there, and both still count for the victory (`lift`). Gone: the per-job lines with veiled goods
(v0.036), the shared-board warning when a rival works the same gang (`ADVISE.rivalEvery`; the port page and the shadow
medal page show the rivalry line, `rivalLine` in `ui/dark.js`), the en-route lines and `ADVISE.darkEvery` (v0.036), the arrival « miss » line (`advisorDarkMiss`). His monthly
parcel tip and « Le gros coup » stay, once each.

### On course or really behind (`sim/course.js`, owner's picks 2026-12-18)

The owner: advisors should tell players who are really too far behind, never in the first 18 months (« early game is all
about development »), and suggest a change of course « only if the current player is really behind the others, and if
another path would look better; if not, there's no point in changing ». One judge, `standOn(state, c, path)`, serves the
advisors and the computer leaders (who change plan with it). It only compares the companies of the same game:

- From game month `COURSE.from` (18), every `COURSE.every` (3) months on the 1st (`courseDue`), it reads how close the
  company and the most advanced rival on that path are (`closeness(...).frac`, the road below, the same % as the rings
  since 2026-12-20; the thresholds below were set on older scales and wait for the owner's review).
- **Dans la course** (in the race): no rival more than `COURSE.behind` (10 points of 100) ahead. **En retard** (behind):
  10 to `COURSE.far` (25) points. **Loin derrière** (really behind): more than 25 points, or a rival past `COURSE.alarm`
  75 % (the official warning) while the company is under 50 %.
- « Le plus riche » (Petruța) has no ring: each company's net worth is pushed to the deadline at the pace of its last
  `COURSE.pace` (12) months (`company.history`, weekly), `COURSE.endless` (36) months ahead in a game with no end;
  under `COURSE.rich` 90 % of the biggest = behind, under 75 % = really behind.
- `lagOn`: the part of the victory where the leader is furthest ahead (the medal's part label). `otherRoad`: another path
  where the company is in the race with at least `COURSE.road` (25 points) on it, the closest one if several; none =
  nothing to suggest.

The advisor's card shows the word of its path next to the victory's name on the steel strip (`.adv-course`, green / amber / red; never a
number; `advisor.course = { word, path, t }`, judged again at once when the player changes advisor, saved, default in
`fillDefaults`). When the word is « Loin derrière », on a check day, the advisor says so, title « Loin derrière », in place of the monthly tip of that month (`farWarning`): first,
when `otherRoad` finds one, that path and its advisor (`road`, once per game: a second one would only contradict the first), else the move for the lagging part (`SHARED.lag`: one sentence
per part; a « Tenue » part means the leader already holds its countdown, so the move is how
to slow it, `blockSay`; on « Le plus riche » the line is how to grow net worth; a part without a move of its own: the current stage's name);
then who is far ahead, in its own voice (`far`). Switching stays the player's choice (one free change a month).

The computer leaders read the same judge to change plan: after `COURSE.switchAfter` (2) checks in a row where their plan
fails (« Loin derrière » on it, or a rival past 75 % on any path, `raceTop`, while they are under 50 % on theirs), at most once
every `COURSE.switchEvery` (24) months, to a plan where `otherRoad` finds them in the race, else back to plan A, and
never to a plan the same check would call failing at once (`steer` in `sim/leaders.js`, [16](16-ai.md)). The advisors keep reading one path at a time.

### How close to each victory: the road (`sim/closeness.js`, owner's picks 2026-12-20 and 2026-12-22)

`closeness(state, c, kind)` → `{ frac, eta, parts: [{ key, id, frac, pts }], … }` is the only scale: it feeds the medal
rings, the 75 / 90 % alerts, the victory page, the judge above, the advisors, the war room and the computer brains
(`victoryProgress.frac` reads it through `setRoad`, so `victory.js` does not import it).

**The rule.** Each part of a victory is worth fixed points out of 100 (`ROAD`), and the % is the points done:
`frac = Σ part.frac × part.pts / 100`.
- **0 to 75: getting everything ready.** **75: everything is ready, the last stage starts.** **75 to 100: the last stage**
  (`ROAD.last` 25): the six-month countdown, or, for sole master, the last rival once outgrown.
- No pace, no estimate, no other company's speed. So the % only falls when the company really loses something: a record
  taken, reputation lost, a countdown started over, a rival growing back.
- It says **how much is left, not when**. The last stage lasted from three months to almost five years in the recorded
  games, because the others defend. A date is shown only while a countdown runs (`eta`, days left; else `null`).

| Path | Getting ready (75) | Last stage (25) |
|---|---|---|
| La plus respectée | office level 3: 10; the five most advanced deeds: 9 each (own progress, `DEEDS[id].progress`); reputation from 50 to 100: 20 (full while the hold runs at 100) | days held out of `repHoldDays` 180: 15; each of the two navy operations: 5 (`ROAD.reputation.navy`; no date shown while one is missing) |
| Compagnie légendaire | the five most advanced record places: 15 each held, up to `chase` 10 while not held (`recordReach`); a contested record loses `proof` 5 until proved again, unless five others are free of any inquiry; the two double records fill two places (`recordWeight`) | days held out of `legendHoldDays` 180: 13; each of the three stunts done: `stunt` 4. While one is left there is no date (`eta`) |
| La flotte fantôme | blacklist (infamy): 10; missions towards ✮4 in each of the four countries: 10 each; order of the seas from `ORDER.rest` 60 to 10: 25, counted only for a blacklisted company (it is the world's gauge) | days held out of `shadowHoldDays` 180, times its own pull over the strongest eligible pull (`shadowLead`) |
| Seul maître à bord | office level 3: 10; 65 shared equally between all rivals (below) | cash to pay the last rival: 15; the offer or claim on him moving towards its vote or deadline: 10 |

**Sole master, rival by rival.** A rival out (bought, broken, bankrupt, whoever did it) is worth its full share.
A rival still standing is worth 40 % of its share for size (`size`: log of the size ratio towards ×`TAKEOVER.size` 2,
over three months, `steadyRatio`), and the **next** one 20 % more for cash (`cash`: net cash over three months, war chest added,
`steadyCash`, towards the price and fee at the lowest offer giving one chance in two, else +100 %). Money counts once: it
can only pay the next rival. The next one is the one already under offer or claim, then the most outgrown, then the
cheapest. The **last** rival's whole share is its size, so everything ready = 75 there too. A rival whose shareholders
would refuse even the highest offer, and who cannot be broken today, counts at most 60 % (`never`), so the company stays
under 75 %. The last stage opens with one rival left, outgrown, and level 3 reached.
A company that can never buy or break (blacklisted, or a computer company that is not a conqueror and has no leader who
could switch plan) has no road: 0.

**Records** (`recordReach`, also read by the legend and counter brains): held 1; free, its value towards the threshold;
a size record held by another, its value towards the holder's kept value + 1; a collection held by another (`binary`,
four of them since 2026-12-22) can't be taken any more: 0, unless its holder is gone; a record counted first by
something else (`RECORDS[id].progress`, « Tout l'avenir à bord ») reads that gauge below the bar.

**Countdowns that wait** (war room, [14](14-rivalry-takeovers.md)): a sown doubt, an open inquiry on a record, a reopened record or a lost
gang star freezes the countdown. The days held stay counted, and only what is to be done again comes off: the reputation
under 100, the star, or `ROAD.legend.proof` (5) points for each contested record, given back as its proof is redone
(`proofProgress`, which `proofs.js` hands over through `setProof`). Records free of any inquiry
fill the five places first (since 2026-12-24): a contested one counts only when the company needs it, the day it really stops
the countdown (`legendFrozen`). A countdown that starts over brings the % back to about 75. Checked on saved games: day 0 = 75 %, day 150 =
95 %, a doubt at reputation 95 on that day = 93 %, a countdown lost at the very end = 74 %.

**The victory page** (`roadBar`, `roadLine`, `missing`, `NEXT_RIVAL` in `ui/victory.js`): one bar per company with a mark
at 75 %, and one sentence (on hover since 2027-01-01, written only when nothing is missing): what is missing (« Il manque : 2 hauts faits, 11 points de réputation »), why a countdown
waits, the victory date while it runs (« Victoire le … si rien ne l'arrête »), or for sole master the next rival and what
is needed against him (`stuck` = `{ why, id, ratio, until }`, `stuckOn`: `list`, `pacifist`, `level`, `never`, `size`,
`board`, `wait`, `cash`, `ready`, `offer`, `claim`). The steps in detail are on hover (`partsTip`).

**Where the points come from.** Respect follows the time its five recorded winners spent on each part. The other paths
were won too rarely to be measured: their points are a judgement, to revise when more games are won.

**Why the scale before was dropped** (2026-12-20 to v0.061: work done over work done plus the time left at the company's
own pace). Read on ten test saves and 32 recorded games: 150 estimates of 160 said « never », which counted as the whole
game; a respect countdown at day 150 read 98 %, then 50 % when a doubt only froze it; in an endless game the % fell
with the calendar alone (sole master 39 → 22 % in twelve months with nothing changed); sole master moved by more than 5
points in 19 to 27 % of months. The same months replayed on the points above: 1.3 to 1.6 %, and the eight recorded wins
all passed 75 % first (about eight other companies passed it without winning). Two scales came before (finished steps
only; equal weights per part), both refused by the owner.

**Who threatens a company** (`threatTo`, `LEAD_RULE`): the rival closest to any victory, at `front` (0.5) or more, with
`ahead` (0.15) over that company's own closest victory. (First built as « 15 points over every other company »: in the
first test games, 2026-12-19, two companies racing neck and neck never left anyone 15 points ahead, and nobody
countered.) Until 2026-12-22 the brains read the % without its hold part, to counter before the countdown; now that
everything ready is 75 %, `front` comes before it by itself, and brains and advisors read the same number. The roads are
computed once per game day (cached). `company.closeLog` only keeps the last two monthly readings of net cash
(`closenessMonthly`).

**Run on 8 leaders' games** (2026-12-22, `docs/balance/history.md`): steadier, rising every year, and every company that
passed 90 % won. It showed two things, fixed the same day on the owner's pick and not run since: conquerors dropped their
plan too early (`steer`, [16](16-ai.md)), and a legend with a contested record stood at 75 % while its countdown waited.
The other thresholds that read the % were set on older scales and are unchanged: `LEAD_RULE`, `COUNTER.full`, `COURSE`'s
gaps, the 60 % that makes a computer partner accept in the War room (`aheadOf`). The computer players' own 60 %
(`AI_WAR.from`) is gone since 2026-12-23: what the target holds decides (`moveBites`, `nearWins`, [14](14-rivalry-takeovers.md)). New values go to the owner first. Adjusted to this scale on
2026-12-22 (owner's ask, « see if you can adjust to it »; [16](16-ai.md), owner's notes): the leaders' `imminent`, and
the respect brain's gains, which now read `ROAD.reputation`.

### The advisor names who leads (`leadLine`, owner's ask 2026-12-18)

« Your advisor should tell you that this player is currently leading because he sees this »; « no need for the advisor to
point the threshold himself ». On the 1st, when a rival threatens the company (`threatTo`), the advisor says it once per victory, title « En
tête », in place of the monthly tip (one line a month: the « Loin derrière » warning goes first): how to slow it first (`blockSay`:
the War room move of that path, `SHARED.block`, once it stops something, `moveBites`; before, what helps meanwhile, `SHARED.blockEarly`), then towards which
victory it leads, in its own voice (`lead`). The card keeps the longer explanation (`blockHow`: `BLOCK_HOW`, `BLOCK_EARLY`). When the move starts to count, the advisor says so once more: it is another move. The why stays on the card (`leadWhy`, one whole sentence per case, singular and plural apart: rivals bought or broken and the office level; records held;
reputation and deeds; blacklist and family countries; « Son compte à rebours tourne déjà »). No closeness number is shown. The advisor's page shows a red row in « Vos chances aujourd'hui » (the leader's portrait for a
computer leader, its colour otherwise, the victory, the why, and once the move counts, what your own path can pay it with, `sparePays`: the kinds you have today minus the ones your victory needs, `AI_PAYS`, and never money for « Le plus riche ») above « À freiner », live.

## Balance targets (CLAUDE.md)

Victory roughly around year 10, every path wins sometimes, none always. See the results history in
`CLAUDE.md` (`node tests/victories.test.mjs`).

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Max says when takeovers can really start (owner, 2026-12-29, card « Yes, change Max's lines », after a blind player followed him, chose ships in June 2027, was told in September to put
  $20.41M aside for a takeover, and had no attempt before July 2029: « from feeling cheated »). Before June he gives both dates (ships now, or takeovers from next July; ships push them one more year), « Bigger
  ships » names the kept takeover promise as well as the assets, and he never asks for takeover money or blows against a rival while no attempt is in hand. One source for the date: `buysFrom` in `sim/pact.js` (the page's
  chances use it too). No rule changed: two years are still the early game, takeovers don't come earlier.
- Comments that fit the moment (owner, 2027-01-01, on the report of an AI player who judged every comment): « Lines should have a TTL. » Viktor when virtue rises: « The advisor understands that some
  compromises are necessary early game, but doesn't like it. » Viktor's « Un navire qui ne sert à rien, ça se remarque » stays. Ours, not theirs: 15 days, warnings read again instead of dropped, cheers last.
- Never the same advice twice, and more than a gimmick (owner, 2026-12-28, after five blind players: « A plus remove any fucking repetition. There's nothing more bothering nowadays than hearing an
  advisor giving the same advice over and over again. They need to find something else to say »; « We need to actually have an extended library of advices for advisors. Its not supposed to be just a
  gimmick »). His example: « max I notice your reputation is close to 30. This can harm your business. Click here to know why. If he clicks, max explains trust and virtue and then : "click on virtue to know how my way of doing
  business should bring it back." ». Then, on a first sample: « I'm all in favor of clickable key words, and then the advisor explains what it is to him. Win should be a key word » ; are the lines « loaded with a bit of flavor […] (especially in
  the way they speak) » ; do they praise the player at a milestone; « Man, these guys are supposed to be the super stars of the game in the lore, and coaches ». Card the same day, on the second sample: « Yes, all of it ». Built: each advice once per
  game, how you win first, eighteen watched values with one sentence per drift, eleven kinds of cheers, a library of 41 subjects in each one's voice, key words. No game rule and no number changed. NOT measured: how often they
  speak in a real player's hands.

- The move first, flavour on top (owner, 2026-12-23: « can someone work on the advisors, their path, what they advise, what they should
  and shouldn't say, and how to stay in character »; 2026-12-24, on first samples of 22 to 25 words: « It's not a bad idea to give flavor,
  but you are doing it at the expense of the shortness of the texts. The goal is really to tie both up. The goal is primarily to help
  players do the next right move. Flavor can be added on it. But I don't want to see someone blabbing about a fictive life of buying coffee, while you
  just need to advise how you should structure your record chase »; card the same day: « Build all five this way »): about 15 words a line, 18
  at most, the move then the reason; flavour optional, five words at most, never a life story. Leo opens with the collections, Max chooses his prey before
  promising buyouts, Grace answers calls for help; everyone looks at cash, debt and freight before saying « buy », speaks when the cash is gone and when
  you leave their road. No game rule and no number changed with it.

- Advisors that hold your hand (owner, 2026-12-22: « can we get a rework on the advices that the advisors give to the
  players? they need to be short, and explain how some things work in the game, especially core things on some victory
  paths », « they need to hold your hand so you do the right things in the right order to be efficient »; the same day, on
  new players: « too many informations in front of me, and too little help to understand what matters »; card the same
  day: « Yes, all five advisors »): one small step at a time, in the efficient order; what to do now, then why; 18 words
  at most for a spoken line (25 until 2026-12-24), 40 for « Comment ça marche »; the basics first, the same for the five; one line a month at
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
  paper records of 2026-12-06 are gone; since 2026-12-22 the four collections stay with the first, last note below); owner's pick 2026-11-29: records you go after,
  not ones that grow with fleet size: city tenders won, best single-voyage profit, laden ice-port voyages replaced the
  30-day tonnage, total tonnage and crew experience records), shadow fleet (owner's pick 2026-12-09, « just waiting
  for 7 years, that's not real fun »: on the international blacklist and « de la famille » (★4) with a gang of every
  embargoed country (owner's pick 2026-12-10, it replaced « a dark job per country »), the order of the seas falls to 10
  and holds there 6 months (owner's pick 2026-12-10, « leaves room for players to react, tension »: one world clock,
  everyone warned, restarts above 10); the eligible company that pulled it down the most over 12 months wins, `pullOf` in
  `sim/order.js`; no ship count). Everyone sees everyone's progress (one medal
  per victory on the control panel, opening that path's page) and is warned at 75 % and 90 % (rule 1). Deeds are badges, records are trophies on the office shelf
  (award scene), misdeeds are grim proofs on a dark side table; a blacklisted company's office turns ostentatious
  (night outside, velvet, chandelier, gold bust, full safe: the rooms « 1b » to « 5b »). The office is
  the Office panel's background on every tab, repainted in depth (owner's pick 2026-12-24, « Repainted in depth », then « Yes, paint the eight others »): level on a brass plate, clickable jukebox, the
  figures on a paper sheet that slides over the room (`ui/officeroom.js`). Each level has its own view and furniture (owner's
  picks): rain on the quay, a fishing harbour at dawn, the harbour mouth at sunset, skyscrapers and the sea from a
  mahogany-and-blue-velvet floor (windows only, no paintings), above the clouds in white and black marble (no wood).
  The view through the window moves, the room keeps one fixed moment per level (rain, morning, sunset, clear day, above the
  clouds; night when blacklisted) and never follows the game's hour. Trophies, deeds and misdeeds are painted finer than the
  room so they stand out on purpose. The Office opens wide (owner's pick, `--panel-room-w`): deeds lie as small medals in a
  sloped vitrine at the room's scale, each case has a small plaque (Hauts faits, Records, Méfaits) and hovering any honour
  shows it large on a paper card; a narrow panel shows the same room, smaller. Office levels are sticky (company maturity) and gate
  takeovers and claims (level 3 since v0.055, level 5 before) and the reputation victory.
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
  with the first (three more collections stay with the first since 2026-12-22, last note below). None of it balance-tested.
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
  lowered (« make players do and achieve more things, not win more by just existing »; his own exception of 2026-12-25, two deeds or misdeeds as one
  record, was taken back on 2027-01-01, last note below). None of this was balance-tested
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
- **The opening** (Clement 2026-12-23): « have a look at the introduction of the salon naval and offer me better options
  for how it looks ». Of the two samples he kept both: « the unveiling should be kept when salon naval happens in western
  ports. harbour at dawn on eastern ports ».
- **The curtains** (Clement 2026-12-23): shown four samples (a ship's bow, a container wall, a great sail, velvet
  redrawn), « all these animations deserve to be taking turns in the game »: built as one a year. The alternatives he had
  asked for were for « the curtains on top », the valance: shown four, he picked « All four, each with its curtain ».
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
  that read the % (alerts 75 / 90, `LEAD_RULE`, `COUNTER.full`, `COURSE`, the war room's 0.6: `aheadOf`, and `AI_WAR.from` until 2026-12-23) were set on the old scales.
  Replaced two days later:
- **The victory % in fixed points** (Clement 2026-12-22): « Victory percentage is something that has been failed to be
  delivered. i think we need a new thread on this. » His pick on the proposal's card: « New scale + one 8-game check »:
  each part worth fixed points, 75 % = everything is ready and the last stage starts, no pace and no other company's pace
  in it, one bar and one sentence on the victory page. Kept from before: the % rises when you get closer, no « steps done
  + next step », the 75 and 90 % alerts stay where they are, and sole master says whom to outgrow. New players told him
  « too many informations in front of me, and too little help to understand what matters »: hence the step details on
  hover only. After the 8 games, his second pick: « Fix both »: computer leaders leave a plan only when far behind on it,
  or when a rival has everything ready while they are under 50 %; a contested record loses 5 points until proved again.
- Collections stay with the first (2026-12-22, the option the owner picked on the card « Make the collection records
  firsts before the replay? », after asking « what woudl you suggest as record rework »): Tout ce qui flotte, La
  flotte complète and Tout l'avenir à bord join Toutes les escales; the five size records keep « do more ». What the
  four replayed leaders' games showed (`recs` in `/mnt/project-files/analysis/run-virtue-ledger-5f2bd31`): La flotte
  complète went 7, 8, 9, 10 families between two companies in three games, a ship bought at each step, and ended
  with whoever owned all ten; Tout ce qui flotte went 15, 16, 18 the same way; the legend leader set La flotte
  complète first in all four games and lost it in three. This departs from his note of 2026-12-21 for the
  collections (« the records are design to be reached by a player aiming to grow and buy big modern ships »): that
  note still holds for the size records. Known consequences: the holder keeps « La flotte complète » after selling
  the odd ships, a rival can only contest it; a human who is second to a collection cannot take it back (the
  Records tab says « pris pour de bon », no warning yet when a rival is close to one). Told to him as an estimate,
  not measured: the legend could come quicker.
- Five changes after the balance check of v0.103 (2026-12-24, the owner's tap « Build all five »; the option he read: « I open
  one PR with the five rules and their docs. In 12 trial games: respect 6 wins, legend 3, nobody 3. Sole master still needs a
  second round. »). Legend: its countdown waits only for a record it needs ([14](14-rivalry-takeovers.md)). Respect: repeat
  reports of shippers count half of the one before ([13](13-reputation.md)). Shadow fleet: customs leave the third star
  ([11](11-grey-black-trade.md)) and a contact falls only once ✮4 is held everywhere ([14](14-rivalry-takeovers.md)). Sole
  master: infamy stops at 100 in the vote, attempts stay until used, twice the size is enough ([14](14-rivalry-takeovers.md),
  [12](12-finance-bank.md)). No waiting time added and no bar lowered, his rule of 2026-12-07. Games, causes and results:
  `docs/balance/history.md`.
- Every path worth some of every player's time (owner, 2026-12-25): « The goal is to make each victory condition and perks interesting enough for
  each player to spend some time on it. Small shadow actions should be worth it for anyone. High reputation should help itself. Some
  records could be interesting to have regardless of legend. » His pick on the card: « All five ». Here: La flotte complète takes 5 % off new
  ships (not 10 %: a new ship resells at 95 %, it would be free money); « Should we make 2 deeds / misdeeds count as records for legend? »,
  built as two for one, twice at most, after he was told that it lowers the Legend's bar a little against his note of 2026-12-19 (taken back on 2027-01-01, last note). The
  three others: the trusted carrier's steps and the lift of the compass ([13](13-reputation.md)), the light first catch
  ([11](11-grey-black-trade.md)). The replay of 12 expert games: `docs/balance/history.md`.
- What pays for each victory is on its advisor's road (owner, 2026-12-27: « what's the best approach for advisors to pave the way towards
  victory? is there a rework neeeded? », then on the answer, no rework but better steps for three of them: « Do the adjustments for Leo
  Viktor and Grace. »). The steps come from the 20 expert games of 2026-12-27: the 14 Respect wins all had « Lanceur d'alerte », « Corsaire »
  and « Le Juste » when the countdown started, 13 « Mers propres »; of the 15 Legend wins, 14 had « L'ami des villes » and 13 had two deeds
  or more; 19 of the 20 shadow fleets bought the family moves. Those computer players do not listen to the advisors: the roads
  themselves were not measured.
- More to do for the fast roads (owner, 2026-12-27 18:10 and 18:28 UTC; approved by card 2026-12-28 02:13 UTC, « Build everything as written »): Respect's
  six months count only with the compass at 75 (« require an order score to trigger the win »); Legend has three stunts out of four. He took
  out a fifth idea, a peace table with impossible guests (« this doenst have anything to do with a stunt »), and added the fight himself (« I would add
  win a harbor fight »; « you can see where you can try to trigger them, and the other players can try to avoid you »). The fight keeps its odds: he offered to
  raise them, and 2 % a day was kept: with a rival crew always docked beside one of yours, that is a brawl within 35 days half of the time, and in 97 % of
  half-years (arithmetic, not measured in games). No waiting time was added anywhere: each condition gives something to do. Respect's compass line was
  taken out on 2027-01-01 (next point).
- Respect wins without the moral compass (owner, 2027-01-01 19:52 UTC): « I think we need to drop this moral compass fixed amount for respect. Having win
  conditions that are mutually exclusive is going to end up even working for one player who has a rules advantage, or stay sterile forever. » Respect asked for
  75 and the Shadow for 10 on the same gauge: on v0.116, 16 Respect countdowns started in 13 games and none finished (`docs/balance/history.md`). What fills the six
  months instead, his pick on a card: « Six months at 100, and two navy operations done meanwhile (three cargoes each). Nobody can block them, and they
  still push the compass up. » (24 possible targets, so a rival supplying the pirates cannot close them all.) Not balance-tested.
- Every sentence of an advisor adds something (owner, 2026-12-30): « look into all the sentences the advisors have for the players, and make sure they : 1. just
  make sense. 2. match the personality 3. Add something by being said. (there's nothing worse than an advisor saying something like : You have to go to the
  broker to buy new ships. After year 3. » 922 sentences were read, 76 judged weak and shown beside a new version. The owner kept two old ones, wrote five and took the others. Two rules given on the
  way: « I would rather tell the player to chose one of his smaller ships to trade or sell than naming it : Maybe the smallest ship actually is assigned a specific job, or has specific crew
  skills », so any smaller ship replaced now finishes Petruța's step, and the advisor's page shows the two smallest instead of one (« give the 2 smallest (3 would bloat it) »); « I have nothing to add is actually adding something. it's a sentence paradox. And it's effective. »
- Beginner tips are the player's choice, asked again every year (owner, 2026-12-30): « ideally, we should ask every year if the player wants more simple tips about the game after year 1 »; « the advisor should ask in his
  own style if the player still need training wheels ». Ours, told to the owner: a no is never asked again (a switch at the foot of the page takes it back), the tips come from the library.
- The pages of Respect, Legend and Shadow in pictures (owner, 2027-01-01), on a first drawing with five places each: « I like the deeds shown this way [...] Could we display more good deeds? the ones
  greyed out are the ones not won yet? if yes, what's the % on this? This also would be interesting to see this % of completion no the other players? » (nine medals, each with its %, for everyone);
  « Legendary : Displaying everything could be complicated if we use the same way. This would need to be done differently. » (each trophy at whoever holds it); « Shadow fleet : where's the infamy? where's
  the count per country of what's still needed? » (this replaces his pick of 2026-12-10 that missions are never counted from afar, for the count only: the jobs themselves still show only at the quay).
  Then, on the second drawing of Respect: « alright, just for the sake of fanciness, could you put a switch at the top right corner of the image, so the medals can slide left, showing only the ones received.
  we click on the switch again, and the non achieved deeds slide back ».
  On that switch, drawn as a lever on the picture: « having it in the menu is better than the image, a slide button (like a menu button, not a physical one, on an image it feels weird. The slide in my
  mind was making move all the medals to the right, making the uncompleted ones get out of the screen, and the gold ones remaining there on the right. » Legend: « free record... you mean records to be taken »,
  « Progress bars need to be encapsulated », « I would rather put under records their bonuses rather than who is on track to own them, since we can see this on this very screen », « the stunt part feels a bit
  left behind ». Shadow: « I like the fact that we can see this info on one screen. unfortunately, it looks like a groceries list, which kinda breaks the vibe of this playstyle. » (hence the rooms).
  2027-01-01, on the third drawing: « the switch button [...] should look like a ui toggle button situated under the image », « the way medals are sliding is exactly what i pictured ».
  The same day he passed on two points of the design review: a rival's grey trophies need their name, and the four chiefs « look surprised, not dangerous ».
  His answer on the chiefs, 14:36 UTC: « If you want the Mafia big bosses to look mysterious and threatening, just draw them from behind. looking at the window. make them face you only when they are family.
  Then their drawing needs to be neither threatening, nor nice. Just make them look like they recognize you is enough. » Then, with the paintings (ElevenLabs, on his credits) in front of him: « Can you make 4 new pictures where they are sitted and invite you
  to sit as well. I need also 4 pictures where they are seen from behind. they can do whatever they want) », and « Yeah, i think i would use seated and the back » (20:08 UTC).
  Then, on the first seated ones: « They all show the same expression. their face is expressing the same thing, while there's a huge difference of culture in the way that you greet someone as a partner in
  these 4 countries. » (20:24 UTC): four greetings, each corrected with him.
  « can you make it darker when there's no stars? » (21:06 UTC). On the objects of the table: « just put what's needed for next level. » (21:10 UTC), so no more total up to ✮4.
- Legend: records only again (owner, 2027-01-01 14:29 UTC): « From now on we will drop deeds for legend. RIght now this victory type doesnt need help. » Two deeds or misdeeds had counted as one record,
  twice at most, since v0.107 (his idea of 2026-12-25). He had asked for a test first (« check if Legend victory wins less but still wins a bit without deeds? »): on the same 13 starts of v0.116, the Legend won
  8 games with the swap and 9 without, one game being luck (`docs/balance/history.md`). Deeds and misdeeds keep everything else: their advantage, the worth of the honours, the yearly promise.
  The page, 21:09 UTC: « for legendary, is the view similar to reputation is possible? (of course we wouldn't hang up trophees) »: the cabinet of the records to take is gone, the ten trophies stand on the quay.
- The medals at the top of the victory pages (owner, 2027-01-02 01:10 UTC): « the logo of the medal, while it looks cool on the right side of the table, looks a bit simple compared to the
  rest of the game right now. Could we enhance the logo's graphical aspect without changing it? » Hence the same logos in metal and enamel, on these pages only; the control panel keeps its own.
