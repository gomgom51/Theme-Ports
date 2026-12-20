# 15 · Levels, honours, victories

Files: `data/offices.js` (`OFFICE_TIERS`), `sim/victory.js` (`VICTORY`, `victoryProgress`,
`levelsDaily`, `victoryDaily`), `sim/honours.js` (`HONOURS`, `DEEDS`, `RECORDS`, `EVIL`, hooks),
`sim/perks.js` (`PERKS`: the advantage each honour gives, one function per rule),
UI: `ui/victory.js`, `ui/codex.js`, office art `ui/officepx.js` (pixel room behind the Office panel, `ui/officeroom.js`; `ui/officescene.js` paints the same room in the award and level-up scenes), trophies `ui/trophyart.js`,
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
In the Office panel's room, records stand in the trophy case, misdeeds on a dark side table and, in the wide room,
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
| sanstache | Sans tache | 540 days without stain, ≥ 12 ships, ≥ 150 deliveries in that period |
| fideles | Partenaires fidèles | 14 shippers at loyalty 10 at once |
| alerte | Lanceur d'alerte | 14 shippers denounced |
| mainspropres | Le Juste | 2 years without embargo trade, discreet parcel, dark job or dirty trick (`handsYears`). The only deed that can be **lost** (owner's pick 2026-12-09): the first such act takes it away with `justLoss` 15 virtue, its cap point, trust bonus and bank advantage (`onDirty`), and it comes back after 2 clean years; the order of the seas moves only the first time (`deedsEver`). Every screen that leads to such an act warns first (`justWarn` in `ui/risk.js`: dark job, parcel, campaign on a rival not blacklisted, embargo trade, even on a ship already marked) |
| ecole | École de la mer | 12 ships with fully trained crews (6 points since the 6th XP step; 16 before the head-office costs, [12](12-finance-bank.md)) |
| merspropres | Mers propres | 2 years without carrying polluting cargo, ≥ 100 deliveries (`seasYears`; owner's pick 2026-12-10, 3 before, 4 before 2026-12-09) |
| pavois | Grand pavois | Win the Pavillon d'honneur at the Salon naval parade `HONOURS.pavois` (4) times (`hon.showWins`; owner's pick 2026-12-19, section below) |
| pirates | Corsaire | 12 pirate attacks repelled |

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
  per curtain: the year's techs (`techShowBody`, « Voir les navires neufs » kept); the jury's picture and its marks,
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

## Records (trophies, one holder; numbered ones can be beaten, a record held on paper is taken back for real)

| id | Name | Threshold |
|---|---|---|
| armada | L'Armada | 15 ships kept 6 months, all at work at the same time at least twice (`armada`, `armadaDays` 180, `armadaBusy` 2; owner's pick 2026-12-10, the best fleet before; 15 ships owner's pick 2026-12-19, 18 before, 26 before the head-office costs) |
| villes | L'ami des villes | 20 city tenders won (`cities`) |
| coup | Le coup de l'année | 20 M$ profit on one voyage (`coup`) |
| ponctuel | Réglé comme une horloge | 320 on-time deliveries in a row |
| glace | Le brise-glace | 30 laden voyages to or from an ice port (`ice`) |
| produits (complete) | Tout ce qui flotte | 15 of 18 goods carried |
| ports (complete) | Toutes les escales | all 66 ports served |
| familles (complete) | La flotte complète | 7 of 10 ship families at once |

**L'Armada, kept and at work** (owner's pick 2026-12-10: "keep 18 ships for 6 months, and make sure they are all
delivering, loading, unloading or shipping at the same time at least 2 times"; 15 ships since the owner's pick of 2026-12-19:
« with the current rythm of the game, and the ability to most players to finish between 5 to 10 years, nobody will ever
achieve it. Put 15. »): every hour `armadaHour` (called from
`stepHour` in `game.js`) counts each company's ships at work (at sea and neither hijacked nor seized, or in port with
`busyWhat` « chargement » / « déchargement »), keeping the day's maximum in `hon.armada.today`. Each day `armadaDaily`
(from `refreshBest`) keeps, for each fleet size n (slot n − 1), the day the fleet last reached n without dropping below
it (`armada.since`) and the days since then when n ships were all at work at the same hour (`armada.busy`). The proven
fleet is the largest n held `armadaDays` (180) days with at least `armadaBusy` (2) such days; `best.fleet` keeps the
best proven fleet, the record's value (no paper part: the value is already "for real"). A fleet bought in a day no
longer takes it; a laid-up ship keeps the whole fleet from counting. The Records tab shows, for the fleet to beat (the
bar, or one more ship than the holder), the fleet, the months kept and the days all at work (`armadaProgress` in
`ui/victory.js`, `armadaTrack`). Old saves (v0.036 and before) keep the best fleet of ships kept three months
(`best.solidFleet`) and start counting at load.

**Paper and solid** (owner's idea and pick, 2026-12-06, measured in `docs/balance/reports/2026-12-06-legend-steal/`):
records are never blocked, but cheap ones are fragile. Four records keep a solid part beside their full count
(`solid` on `RECORDS`): La flotte complète counts the families among ships kept `HONOURS.solidDays` (90) days (from
`ship.boughtT`); Le brise-glace, Tout ce
qui flotte and Toutes les escales count only solid voyages (`onTripPaid`, called where a trip's revenue is written:
contract delivery, trade sale at destination): laden (contract, trade or aid), hold filled to `solidFill` (50 %) or
more (`trip.fill`, set at departure from `shipDwt`) and paid (revenue above the trip's costs); a solid voyage marks its
good and both its ports (solid ports never exceed `portsServed`). L'ami des villes, Le coup de l'année and Réglé comme
une horloge are solid by nature.
- A free record goes to the first company over the bar with its full count, paper included.
- A rival takes a record by an honest move as soon as its solid part beats the holder's and reaches `stealShare` (half)
  of the bar, "complete" records included (`checkRecords`). A numbered record is also beaten as before (higher full
  count over the bar), but paper never beats a larger solid part. The holder wins it back only by doing better for real.
- A record is "on paper" when its solid part is below its value (capped at the bar) (`onPaper`); the Records tab and
  the guide say « sur le papier (N pour de vrai) » or « solide », and show a rival the solid count that takes it back
  (`recordProgress`). Saves keep the holder's solid part on the record (`solid`); old saves start every solid count at
  zero.
News and notes say when a paper record is taken back (« reprend pour de vrai »).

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

couteau (30 dark jobs), passeur (60 parcels), embargo (300 M$ embargo trade), marionnettiste
(25 hostile moves), ennemi (first blacklisted, complete), fossoyeur (the most money made to lose by your campaigns, at least `HONOURS.dealt` 50 M$: ships and customers fronts,
hits actually dealt, a joint campaign's split half and half, `onDealt` → `hon.dealt`; owner's pick 2026-12-08: the old
rule, 2 rivals bought or ruined, almost never happened and never for a shadow company, which buys nobody. Buyouts and
ruins still count in `hon.eliminated`).

Counters are updated by hooks: `onDelivered`, `onTradeSale`, `onEmbargoTrade`, `onStain`, `onDirty`,
`onAid`, `onTenderWon`, `onVoyageProfit`, `onIceTrip`, `onDenounce`, `onRepelled`, `onSpill`, `onDarkDone`, `onParcel`,
`onHostile`, `onEliminated`;
checked daily in `honoursDaily` (which also applies clean-conduct virtue).

## Image: honours as company value (owner's pick 2026-12-09)

Each honour held (deed, record, misdeed) adds to the company's net worth `IMAGE.k` 2 % × n² of its assets, capped at
`IMAGE.cap` 50 % (`imageShare`, [12](12-finance-bank.md)): the first counts little, three already +18 %. It makes a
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
  outcome, a parcel's or dark job's pay and discretion step, the length of an embargo mark, a campaign's leak odds and
  parry price, a yard's delivery date. Costs read at the moment they are paid (port fees, icebreaker escort,
  head-office costs, insurance, interest) follow the holder of the day.
- `sim/perks.js` imports nothing from the simulation: `hasDeed`, `holdsRecord`, `holdsEvil` and one factor function per
  advantage, called where each rule is computed, so the screen and the roll agree, for the player and for rivals.

| Honour | Advantage | Constant (`PERKS`) | Where it applies |
|---|---|---|---|
| Main tendue | No port fees in the cities helped (aid delivered on time there, kept in `hon.aidPorts`; cities helped before this version are not known) | — | `portFeeK` in `eco.shipPortFee(ship, port, state)` |
| Sans tache | Insurance a quarter cheaper | `insurance` 0.25 | `insuranceK` in `premiumPerDay`, `fleetPremium` |
| Partenaires fidèles | Loyal shippers reserve twice as many contracts (the proposal said "one more": built as twice the reservation share) | `reserve` 2 | `reserveK` in `clients.reserveFor` |
| Lanceur d'alerte | The trick a shipper has in store (partial payment, unjustified deduction, late payment) is marked on the contract before signing | — | `foulPlay` / `foulLine`, see [05](05-contracts-clients-payments.md) |
| Le Juste | Bank 2 points cheaper (floor 1 %) | `loan` 0.02 | `loanCut` in `interestRate` |
| École de la mer | A new crew starts with 2 experience points (ship bought or delivered, crew replaced after a seizure) | `crewXp` 2 | `crew.newCrewXp` in `createShip`, `dark.js` |
| Mers propres | Image-minded customers pay their top price whatever the virtue | — | `imageTop` in `clients.imageFactor` |
| Grand pavois | Press (image) campaigns against you hit half as hard | `press` 0.5 | `pressK` in `plots.campaignForecast` (image front `points`), fixed at launch |
| Corsaire | Pirates attack half as often | `pirates` 0.5 | `piratesK` in `piracyRisk`, `piracyHour` |
| L'Armada | One more ship free of head-office costs | `freeShips` 1 | `core.fleetFree` (daily charge, buyout window, AI ship limit, `ui/fleetcost.js`) |
| L'ami des villes | Every tender seen one day before the others (added to a tender-insider home port's lead) | `tenderDays` 1 | `trade.tenderAhead`, see [06](06-trade-tenders-finance.md) |
| Le coup de l'année | Golden deals pay 10 % more | `golden` 0.1 | `contractK`, fixed at signing (`acceptContract`) |
| Réglé comme une horloge | Every contract pays 3 % more | `contracts` 0.03 | `contractK`, fixed at signing |
| Le brise-glace | Icebreaker escorts are free (ports and Northern Sea Route) | — | `freeEscort` in `ice.escortFee(ship, state)`, `escortText` |
| Tout ce qui flotte | Price trends shown: ▲ ▼ on every trade line of every ship (as Vieux briscards rank 3) and on the selling prices of Markets → Goods (one month ahead) | — | `seesTrends` in `ui/intel.js` (`feelsTrend`, `marketTrendTag`), `trade.marketTrend` |
| Toutes les escales | Port fees 15 % cheaper everywhere | `portFees` 0.15 | `portFeeK` |
| La flotte complète | Yards deliver 20 % sooner | `yard` 0.2 | `yardK` in `actions.buildDays`, fixed at the order |
| Le couteau dans le bureau | Gangs pay 15 % more (parcels and dark jobs; the fine, 3 × the pay, follows) | `gangPay` 0.15 | `shady.gangPay` at the offer (dark job, quay proposal) or at loading (parcel of the pool) |
| Le passeur | Ships one step more discreet at port customs (not sea patrols) | `conceal` 1 | `shady.stepUp`, `cargoSteps`, see [11](11-grey-black-trade.md) |
| Briseur d'embargo | The embargo mark lasts six months instead of twelve | `taintDays` 182 | `shady.markDays`, stored on the mark (`taint.days`) |
| Le marionnettiste | Campaigns leak half as often | `leak` 0.5 | `leakK` in `plots.campaignForecast` (`expose`), rolled at launch |
| Ennemi public numéro un | The shadow bank lends its full credit instead of half (kept for good: the misdeed never changes hands) | — | `fullShadowCredit` in `core.creditLimit`, `shadow.shadowCreditFull` for the warnings |
| Le fossoyeur | Parrying its campaigns costs a rival 25 % more | `parry` 0.25 | `parryK` in `plots.campaignForecast` (`counter`), fixed at launch |

A joint campaign averages the two payers' leak and parry factors. Nothing here was measured: the advantages wait for
the next full balance check.

## Victories (`VICTORY`)

| id | Name | Win when |
|---|---|---|
| domination | Seul maître à bord | « Maître des mers » (owner's pick 2026-12-15, replaced the three steps of 2026-12-04): hold `domSeas` 5 of the 7 seas of the world at once (`seaHeld`, `sim/seas.js`, below; 5 since 2026-12-19, 4 before; seven seas since 2026-12-17, before: 8 of 16 regions), then keep them `domHoldDays` 360 days, twelve 30-day months (`domHold`; 180 until 2026-12-19, owner: « sole master needs to hold 12 months »). Every counted rival ruined or bought still wins at once; a blacklisted rival still standing is not counted for that (`dominationRivals`) |
| reputation | La plus respectée | reputation 100 with ≥ 5 deeds and level 3 (`repLevel` 2, owner's pick 2026-12-10: level 4 asked for 100 M$, the sole master's yardstick), then held 180 days at 100: fallen under 100, it has `repHoldGrace` (30) days to get back, or the countdown starts over (`repHold` {since, below}; owner's pick 2026-12-19 replacing the floor of 95: « go back to 100 in a defined limited time if he wants the streak to hold »). The days under 100 still count. The council's backing (« Le conseil vous soutient », [10](10-world-events.md)) counts the seat's reputation `COUNCIL.backBoost` (5) higher for the hold, never above 100; reaching 100 still needs the real score |
| legend | Compagnie légendaire | hold 5 of the 8 records at once, then keep them 180 days (`legendHoldDays`, clock `legendHold`, restarts the day one is lost) |
| shadow | La flotte fantôme | owner's pick 2026-12-09 (« just waiting for 7 years, that's not real fun »): on the blacklist and « de la famille » (★4, `sim/mafia.js`) with a gang of each embargoed country (IR, VE, RU, KP; Russia from any of its cities; `familyIn`, owner's pick 2026-12-10, it replaced « a dark job per country »), and the order of the seas falls to `shadowOrder` 10, then holds there `shadowHoldDays` 180 days (owner's pick 2026-12-10: « leaves room for players to react, tension »; one world clock `state.shadowHold`, started when the gauge is at 10 or less with an eligible company, everyone warned, restarts when the gauge goes above 10 or nobody is eligible); at the end the winner is the eligible company with the biggest own pull on the gauge over the last `ORDER.pullMonths` 12 months (`pullOf` in `sim/order.js`, `shadowLead`). No ship count. |

- Progress (`victoryProgress`) = mean of parts. Domination has two parts while a counted rival stands: « 1. Mers »
  (seas held / 5) and « 2. Tenue » (days held / 360). So 50 % = 5 seas, 75 % = 6 months held, 90 % = about 10.
  Once every counted rival is bought or ruined: « Concurrents éliminés », done.
- The seas clock (`victoryDaily`): it starts the day the company holds `domSeas` 5 seas (`domHold = { since, told }`) and
  restarts from zero the day it holds fewer, checked every day right after the seas are read (`seasDaily` then
  `victoryDaily`; owner 2026-12-19: « If at any moment the number of controlled seas goes below the expected number, it
  resets », as built since 2026-12-15) (`victoryMarks.domination` is cleared so the 75 % and 90 % alerts fire
  again). Rule 1: when it starts, a news item and a note to every human (the leader: keep them 12 months; the others:
  take one sea back, more tonnes there than the leader, 🚩 medal); a restart within 90 days (`domRetell`,
  `domTold`) is not announced twice; when an announced clock is lost, everyone is told. The important notifications
  keep a line with the victory date while a clock runs (`ui/alerts.js`).

### Maître des mers: the seven seas (`sim/seas.js`, `SEA_RULE`; `sim/regions.js`)

Owner's pick 2026-12-15 after a human playtest of v0.044 (« grinding sole master is not fun »: the first move was to
climb to office level 5, then buy the smallest rival and wait 24 months; the net-worth tests grew with size, so the first
company at level 5 was already out of reach). Opinions from three gameplay threads, then the owner's « Master of the sea
is a brilliant idea ». Simplified 2026-12-17 after his playtest of v0.048 (« too complicated to follow for a human. There
are too many subsets, and you keep losing influence here and there… not make the victory easier, just less complex »):
16 regions became 7 seas, points by ship size became tonnes, and a held sea now stays with its holder while it is first.

- **Seas** (`SEAS`, save order `SEA_IDS` append-only, `seaOf(port)`, `seaAt(ix)`, all in the leaf module
  `sim/regions.js`: it reads only the state and the data, so the economy and prospecting can call it without an import
  loop; tonnes, shares and holders stay in `sim/seas.js`). Each sea has its own port list, built from the home-port
  picker's groups (`PORT_REGIONS` in `data/ports.js`, which keep their 16 groups for the picker), with Djibouti moved
  to the Middle East (`MOVE`): Europe 11 ports (`eur`: northern Europe and Baltic, Mediterranean, Black Sea), Afrique 11
  (`afr`), Moyen-Orient 8 (`moy`, with Djibouti), Inde et Asie du Sud-Est 9 (`ias`), Asie de l'Est et Océanie 9
  (`aeo`: Port Hedland's ore to China stays inside one sea), Amériques 12 (`ame`), Grand Nord 6 (`gno`: Russian Arctic,
  Alaska and Canada; kept small for its own climate, owner 2026-12-17).
- **Score: tonnes loaded** (owner 2026-12-17: no points by ship size, « this is making people swarm small boats
  everywhere »). A paid voyage (`kinds`: contract delivered, trade sold, emergency aid) that left with the hold at least
  half full (`fill` 0.5, the trip's `fill`) counts its tonnes, deadweight × the trip's fill (`seaTonnes`), in the sea
  where it loaded and in the sea where it delivered (once if the same). A ship of `young` 5 years or less counts
  ×`youngK` 1.5, a ship over `old` 20 years ×`oldK` 0.5 (age on the delivery day, `seaAgeK`; the owner's « reward
  players who invest in bigger or new ships »). Dark jobs, parcels and empty legs count nothing. Small ships keep a
  role where big ones can't enter (a Capesize takes 9 ports, a VLCC 3).
- **Who holds a sea** (`ruleOf`, `nextRulers`; « keep while first », the option the owner tried 2026-12-17): a sea with
  no holder goes to the company in the race with MORE THAN HALF of its tonnes over the last 12 months, with at least
  `floor` 100 000 t in all (a guess, unmeasured: two Panamax loads, the spirit of the old 12 points). Then it stays with
  its holder as long as nobody has more tonnes there; the company with the most tonnes among those that overtake it
  takes it over, never nobody. It goes back to nobody only if the holder has no tonne there left over 12 months, or
  leaves the race (bankrupt or bought); it is then taken again by the more-than-half rule.
- **Cap: one sea per office level** (owner's decision 2026-12-16, « regions you can control = office level × 2 », mapped
  to the seven seas): a company holds at most `seaCap` = office level (1 to 5) seas; at its cap it takes no other (an
  overtaker at its cap leaves the sea with its holder). So the victory needs office level 5 (300 M$, kept by the owner
  2026-12-19 when the victory went to 5 seas), and the route matches it: one sea at level 1, two at level 2, five at
  level 5. The cap is read again after each sea, in save order.
- Tonnes live in twelve 30-day blocks (`company.seaPts`, 12 × 7, ring indexed by `state.seaBlock`); the oldest block is
  emptied when a new one starts (`rollSeas`). Holders are read again every day (`seasDaily`, `state.seaRulers`): each
  change goes to the news (« X y fait plus de tonnes que Y et en devient le maître »), and a human who gains or loses a
  sea gets a note (toast with « Les mers »; a gain says « n sur cap possibles à votre niveau »). No news while the
  victory is off or claimed.
- **Holder's advantages** (owner's pick 2026-12-16: « Increase golden contracts, and demarchage odds, with 1 and 5 »;
  his read: « all players can focus some regions, and I like the fact that it forces sole master to play embargoed
  zones »; `SEA_PERKS` in `sim/regions.js`, `holderOf(state, port)` / `holdsPort`), for every company, player or rival,
  in the ports of each sea it holds, and nothing while the victory is switched off in the game settings (`seasOn`):
  - port dues −`fees` 25 % on arrival (`seaFeeK` in `eco.shipPortFee`, multiplied with the « Toutes les escales »
    record: −36 % with both); the trip cost's hover says « mer tenue, −25 % »;
  - golden deals twice as often: each new port contract (not one made for a ship: prospecting, family) gets a second
    `GOLDEN_CHANCE` roll; a deal won that way (`seaDeal: true`) is kept for the holder `goldenDays` 5 days
    (`reservedFor` / `reservedUntil`, outside the port's pool like a loyal shipper's offer), then lives its usual 2 to 4
    days open to all (`makeContract` in `economy.js`). Others see it greyed: « Affaire gardée à X, maître de la mer,
    jusqu'au … » (`clientRefusal` kind `region`, checked before the shipper). Measured on one 3.5-year AI game (16
    regions): golden deals 3.1 % of contracts outside held regions, 5.5 % inside;
  - prospecting +`prospect` 10 points of odds (`parts.region` in `prospectOdds`, its own line « mer tenue »).
  What is signed stays signed (rule 1): the advantage counts on the day of the departure, the contract or the prospecting.
- **Ships coming for the steal** (owner, 2026-12-16: « the only valuable info for humans: a potential ship coming for the
  steal »; a rival ship's sheet already showed its destination, arrival date and cargo): `seaThreats(state, ctx, id)` lists,
  for each sea `id` holds, the rivals' paid voyages under way (at sea, or a contract being unloaded) with the hold
  half full that will count there (load or delivery sea), with tonnes and estimated arrival, and replays them in
  arrival order on today's tonnes with the same rule and cap: `lost = { at, by }` when the sea would pass to `by` (old
  blocks leaving the 12 months are not counted). The sea table shows ⛵ +tonnes on such a sea of yours (⚠ in red when
  they take it; the ships, dates and outcome on hover), and the important notifications warn as soon as ships already
  under way would take it (`ui/alerts.js`).
- **Sea dues and the shippers' fund** (« droit de la mer », « caisse des chargeurs », owner's pick 2026-12-19: every
  other path pays for its goal, so reigning must cost something and contesting must pay; `SEA_FUND` in `sim/seas.js`):
  at the start of each 30-day block (`seasDaily`, once per block, `state.seaLevyBlock`), a company holding n ≥ 2 seas
  pays `levy` 0.5 % of its net worth for each sea beyond the first (`seaLevy`, booked `mers`), and the sum goes in equal
  parts into the fund of each of its seas (`state.seaFunds`, `levySeas`). One sea costs nothing, so a company that holds
  a single sea by its trade never pays. The day another company takes a sea from its master, it receives `share` 90 % of
  that sea's fund (booked `mers`; the shippers' council keeps 10 %, owner: « It shouldn't be the whole pot. I'm afraid of
  100 % cash moves »); a sea that falls back to nobody (no tonnes, master bankrupt or bought) empties its fund (the
  council keeps it). Standing second earns nothing (owner: « So... the best plan is to stay second and cash in? » ruled
  out paying the chaser). Nothing while the victory is off in the game settings (`seasOn`). News and the notes name the
  payout (« … et touche 525 k$ de la caisse des chargeurs ») ; a human's note when a second sea is gained gives the
  monthly dues. The payout's film belongs to the scenes thread (note kind `sea` with `paid` and `sea`).
- **Buyouts** ([14](14-rivalry-takeovers.md): an offer, a fee per try, the shareholders' vote since 2026-12-17), an
  optional shortcut: the ships kept count from the buyout; the bought company's tonnes stay in its seas as nobody's
  until they leave the twelve months (`ghostPts`: counted in the sea's total, never a holder; grey hatched segment
  in the sea table, `.sea-ghost`). A company ruined (bankrupt, not bought) loses its tonnes. No blacklist rule: a
  blacklisted company's honest voyages count.
- **On screen** (no new button): the 🚩 medal's « La course » tab shows « Les sept mers » under the race card (hover its
  title = the whole rule): a bar per sea stacked by company colour (a tick at 50 % only on a sea with no holder, the
  share to pass to take it), the holder and its tonnes (« à vous », « personne », « trop peu de trafic »), your own
  tonnes (your share on a sea with no holder), « ▲ à portée » on your closest sea (`nearSea`, `seaReach`: your tonnes
  against the holder's, or against the other half), « · plafond » in orange when you load enough to take a sea but are
  at your cap (hover: the next office level and its net worth), one line « Une mer par niveau de bureau : vous pouvez en
  tenir n », one line on the sea dues (yours each month, or the rule when you hold one sea or none; `.sea-levy`), a
  fifth column with each held sea's fund « caisse x M$ » (hover: what its taker receives; the funds you could take in
  ink, your own in grey, `.sea-fund`; no 💰, which means money coming to you, design flag 2026-12-19), and one line on what
  holding a sea gives (hover: the full advantages and the ⛵ / ⚠ marks). While the 🚩
  page is open the map is tinted by holder (nearest-port grid clipped to the sea, sea names in the holder's colour,
  `ui/seamap.js` `LABEL_AT`, `mapSeas` on the panel); ☰ → Affichage → « Mers sur la carte » keeps the tint on all the
  time (`pda-sea-map`). Hovering the ranking (bottom left) shows every sea in its holder's colour; on a company's name
  or emblem, only its seas, with a small card giving its count out of 7 and their names (`ui/seaheld.js`, owner's picks
  2026-12-17). The grid has two cells per degree, so the edge between two holders stays sharp (a fade would mix two
  colours into a third company's). On the two pixel map styles (Pixel, Pixel fin), whose dark textured sea swallowed
  the 42 % tint, the holder's colour is strong: 72 % at the port, 88 % for blue and turquoise hues (`STRONG`, owner's
  pick 2026-12-15), and the sea names are in ink with a halo of the holder's colour there. Blue and turquoise holders
  still read as lighter sea, so their seas get a pale texture on top, on the map's pixel grid (`MARKS`, `seaMarks`,
  `drawSeaMarks` in `map.js`).
- **Old saves**: before 0.046, `seasFromTrips` rebuilds the 12 months from the ships' trip logs (the last 20 voyages of
  each) and the old number-one clock is cleared. A 16-region save (0.046 to 0.048, save version 7) goes through
  `STEPS[8]` in `sim/migrations.js`: its points can't become tonnes, so the seas are rebuilt the same way from the trip
  logs (holders found by the take rule, capped, until stable); its countdown stays if the company still holds `domSeas`
  seas (`victoryDaily` clears it otherwise, with the usual note; a 0.050 save's clock at 4 seas is cleared that way).
- Rivals: [16](16-ai.md) (`AI_SEAS`). The seven seas, the tonnes, the floor, 5 seas and the cap are not balance-measured yet.

- The legend clock (`victoryDaily`, owner's pick 2026-12-06): it starts the day a company holds five records
  (`legendHold = { since, told }`) and restarts from zero the day it holds fewer; rule 1 as for domination: a news item
  and a note to every human when it starts (the others: take one of its records, a paper one is taken back for real),
  told again on loss, a restart within `domRetell` days not announced twice (`legendTold`); the important notifications
  keep a line with the victory date while it runs (`ui/alerts.js`). Progress = records held / 5 and days held / 180
  (two parts), so the 75 % and 90 % alerts fire after about 3 and 5 months of holding.
- A blacklisted company counts every rival. If the last clean rival goes on the blacklist, the leader wins at once
  (said before the line is crossed, `crownedByBlacklist`); a rival that leaves the race also lowers what the leader
  must outweigh.
- Computer rivals: only conquerors buy, so they are the ones that walk the steps (a builder that outweighs everyone
  has no first buyout unless one of its campaigns ruined a rival). `aiTarget` (plots) aims non-conqueror campaigns at any
  rival at 60 % of a victory: a leader one step from its clock is already a target, and at 75 % the AI offers a joint
  campaign against the closest one ([14](14-rivalry-takeovers.md)).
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
  panel `victory` (`ui/victory.js`) with tab `course` plus, per path: domination → `concurrents` (takeovers,
  campaigns) and `classement`; reputation → `hauts-faits`; legend → `records`; shadow → `mefaits`.
- Victories can be switched off per game (`settings.victories`); the time limit decides otherwise
  (ranking by net worth). The first victory ends the game (`state.victoryClaimed`, `state.over`).

## Advisors (owner's design 2026-12-07, `sim/advisors.js`, `ui/advisors.js`)

Victory colours (owner's pick 2026-12-07, rail medals `.vic-btn`, medal drawings `vic_*` in `tools/icons/icons.mjs`,
advisors `data-vic`): domination red, reputation white (dark text; the ★ score stays gold), legend blue, shadow purple;
« le plus riche » (no victory, the time limit) green. Each colour has a flat texture and an outline (owner's picks
2026-12-07): domination flag cloth (fine weave, one soft fold), black iron outline; reputation marble, gold outline;
legend waves, yellow outline; shadow fleet shadows, silver outline; le plus riche banknote stacks, brown outline. The
textures are SVG tiles in `web/css/vic/`, set with the outline through CSS variables in `style.css` (`[data-vic]`,
`.vic-btn[data-victory]`: `--vic`, `--vic-bg`, `--vic-edge`, `--vic-line`, `--vic-ink`, `--vic-text`); the rail rings and
the advisors' medal rings show the texture as the progress fills (`--vic-rest` for the part to come), outlined. The
medal drawings take the outline as their metal rim and the texture on the enamel (`medal(dark, light, metal, tex)`,
`GOLD`, `YELLOW`, `SILVER`, `IRON`, `TEX`). Flat shapes only (smooth icon style, COLR font: no gradient, no grain).

One guide per way to win, so a new player has a goal instead of just buying ships. **No gameplay bonus**: an
advisor walks the company along « La route » of its path, one stage at a time, explaining how that part of the game
works, and gives at most one tip a month from the company's own numbers.
Each human company has its own; computer rivals have none. No random draw (seeds unchanged).

| id | Advisor | Path | Look (archetype, no real name, logo or flag) |
|---|---|---|---|
| max | Max Mako « le Requin » (default) | be the richest at the end, and stop the others winning first | 80s broker, slicked blond hair, pinstripes, black tie with yellow stripes, brick phone |
| petruta | Petruța Marinescu « DG » (owner's pick 2026-12-15, replaced Prince Zafir « l'Acheteur »; « DG » from *Degetul*, the finger that moves the whole harbour; old saves move from `zafir`, `fillDefaults`) | Seul maître à bord | harbour master of Constanța (Mer Noire), about 40, Romanian, worked on every continent; portrait (owner's picks 2026-12-15: face drawn from reference photos, light-brown hair loose to the shoulders, red wool coat, black scarf, on the stone quay of her port with a moored hull and a tug far out near the horizon, at the scale of its distance (2026-12-15); `drawPetruta` = `CAST.petruta` in `ui/advisorcast.js`) and rail icon (`ADVISOR_ICONS.petruta`); while she talks the mouth stays shut and the lids drop on each « … » (`MOUTHS.petruta.silence` frames, `quiet` in `ui/advisors.js`) and « Bine » gets the shadow of a smile (`praise`) |
| grace | Grace Hautecœur « la Grande Dame du Conseil » (member of the maritime council, owner's pick 2026-12-09) | La plus respectée | elegant speaker in the maritime council chamber, the council's world chart behind her (owner's pick B « la grande carte », no seal, no window, empty benches) |
| leo | Leo Kwan « le Blouson » | Compagnie légendaire | keynote CEO, black leather jacket, record chart and gold cup |
| viktor | Viktor Grom « l'Iceberg » | La flotte fantôme | cold heavyweight, blond flat-top, commando plate carrier (no uniform, no insignia) |

- **When:** Max presents the guided tour from the first minute (owner's pick 2026-12-12: « the visite guidée should be
  with max from min1 »): his card and a welcome line in the tour's welcome window (`guideWelcome`), then his portrait
  and name at the left of every tour bubble (`guideFace`, `ui/guide.js`), with a line of his own on the first-contract
  step (`say` on the step); he keeps presenting the tour after another advisor is picked (the tour steps are unchanged). After the first contract is cashed in (no payment left waiting, or 3 deliveries),
  the « Quelle victoire visez-vous ? » window opens (`pickAdvisor`), same without the tour. Victory first (owner's
  pick 2026-12-07, so players see that each advisor leads to one path): each card, outlined, opens on a textured band in the path colour
  with the victory's medal (the rail disc, `medal`), its name and its rule in one line (`pathRule`, numbers from
  `VICTORY`), then « Votre guide » with the portrait, name, nickname and quote (italic serif like the game's other
  quotes); under the band, « Premier pas : » and the goal of the stage the company would start at with that advisor
  (below); buttons « Viser cette victoire », « Garder ce cap » on the current one (raised). Closing it keeps Max. The
  greeting is followed by that stage's explanation. Old saves: Max, a green dot, no window (`fillDefaults`); a game
  that already had an advisor (v0.030) hears its current stage once (`route: null`; the two actions' `ready` is
  dropped).
- **Change:** free once per calendar month of the game (`canChange`, `changed`; the first pick does not count); the
  card shows the next date (`nextChange`). Switching starts the new advisor's road at its first stage not done yet
  and skips its lines already earned, silently.
- **Where:** the « Conseil » rail button under Journal (same shape as the other rail buttons, so it doesn't read as a
  fifth victory medal), with the advisor's smooth icon, a small disc of its victory at the face's right (`.rail-goal`,
  clear of the label and of the count badges' corner) and a green dot when it has something new (`unread`). It
  opens panel `advisor` (header icon = the victory, not a second face): portrait (click = hear the last line again),
  « Votre objectif » box with the medal ring, the victory name and progress (Max: rank in the ranking), « Pour
  gagner : » and the full rule (`pathFull`), « La route » (below), this month's tip, Max's « À freiner » (rivals at
  75 % or more of a victory, with how to block each, `BLOCK_HOW`), past advice (folded), and
  « Changer de conseiller ».
- **The talking box** (owner's pick: a talking portrait like old 16-bit flight-school instructors): cream, top
  border in the path colour (not the tour's navy), an « Objectif : <victoire> » pill (textured, outlined) under the name, then the line's
  title (« Étape 2 / 5 · … », a moment's name, « Ce mois-ci ») if any, the portrait animated while the text types (mouth by letter,
  blinks, one gesture each; `timeline`), 80 ms a frame, click = finish then close, closes by itself once read.
  It never pauses the game and waits behind windows and scenes (`blocked`). Owner's pick 2026-12-12 (« pop up on the
  left side, and talk over the opportunities. Not behind the ships »): it pops in on the left, over the opportunities
  column (left edge on the column's, top just under the « Opportunités (n) » button so the count stays readable, never
  down onto the ranking), slides in from the left (`.pop`) with one light strike of the ship's bell (`play('advisor')`
  in `audio.js`: the first strike of `cloche.mp3`, higher; a stand-in until the owner brings the advisor's own sound),
  no new strike when a line follows the previous one within 1.5 s (`POP_QUIET_MS`); full size (portrait 264) up to
  the open panel or the rail, smaller (portrait ×2) when room is short (`place`). Animations off: resting face, no
  slide, the whole text at once. Lines are kept in the advisor's log, not in the public newspaper.
- **Rule 1, no doubling:** the official 75 % / 90 % warnings stay in `victory.js`. A stage finished on a step that
  already has a scene (office level, deed, record, blacklist) gets no victory line: the advisor only explains the next
  stage, after the scene (the box waits behind scenes).

« La route » (owner's pick 2026-12-08, after « 16 cargo ships in the first month reads like a shopping list »;
`routeOf`, `advisorRoute`): 4 or 5 stages per advisor, one at a time. Each stage has a name, a goal reachable in a
few months, « Comment ça marche » (two or three neutral sentences: how that part of the game works, why, and where to
click), the same thing in the advisor's voice (spoken once when the stage opens, title « Étape N / M · name »), a
progress line and a done test. Never « buy N ships »: a line says which ship or move fits and why (Viktor: small old
cargo ships, because customs check them less, their hold suits dark jobs and they are cheap enough to lose); a
victory's own numbers only show in its last stage, as progress toward the rule. The road only moves forward
(`advisor.route = { at, t }`, `t` = the last time the stage was spoken): when the current stage is done, the next one
not done yet opens (stages already done are skipped silently). The
last stage is the victory itself. Card: every stage listed by name on a line, finished ones ticked, the current one
open (goal, explanation, progress in the path colour), later ones by name only.

| Advisor | Stages (goal) |
|---|---|
| Max | 1 Gagner à l'aller et au retour (3 voyages in 4 laden over the last 90 days, at least 4: `ADVISE.loaded`, `loadedMin`) · 2 Grandir avec ce qui rapporte (3 ships, none that has lost money since purchase among those owned `ADVISE.yieldMonths` (6) months or more: `ADVISE.earners`) · 3 Une image qui vaut de l'or (owner's pick 2026-12-09, replaced « Les bons navires », bulk for half the fleet, which no rival reached in 128: `ADVISE.images` (3) honours held at once, deeds, records or misdeeds, `honoursHeld`; explains the image share 2 / 8 / 18 % … up to 50 % of the assets (`IMAGE`), deeds kept for good except « Le Juste », records and misdeeds leave with them, office levels and lenders count assets only) · 4 Rester numéro un (rank, months to the end; the ranking counts image) |
| Petruța | « Maître des mers » (owner's pick 2026-12-15; rebuilt for the seven seas 2026-12-17, owner: « we need to rebuild a bit Petruta as well »): 1 Votre mer (hold the home port's sea; explains the take and keep rule, the tonnes with their age weights, the 12-month window and one sea per office level; progress: your tonnes against the holder's, or your share) · 2 Deux mers (2 at once, office level 2; a line feeds both its seas, a sea passes to whoever loads more there, a new ship counts more; progress names the sea closest to flipping, `nearSea`, and the office level still needed) · 3 « 5 mers » (`VICTORY.domSeas`, office level 5; the clock starts, everyone is warned, a buyout helps: the ships kept count at once) · 4 Les garder (12 months with 5, a line at 6 months, `ADVISE.domMonths`; watch the seas where a rival is close behind, ⛵ / ⚠) |
| Grace | 1 Être fiable (trust `ADVISE.trust` 90) · 2 Soigner son image (virtue `ADVISE.virtue` 90; a green-city home, `HOME.green`, adds the profit-tax cut above `HOME.greenTax.from`) · 3 Une place à la table (owner's pick 2026-12-09: the maritime council seat, `seatOf` in `sim/council.js` = reputation `COUNCIL.rep`, `COUNCIL.deeds` deeds, off the blacklist, best rating; explains the yearly measure, +`COUNCIL.order` order, the emergency session under 40 and the three quickest deeds; progress names the company seated ahead; no « conseil » in the stage name, the word is on the rail and the council window already) · 4 Les hauts faits (5 deeds; each gives an advantage; progress names the closest deed) · 5 Cent, tenu six mois (reputation 100, level 3 (`VICTORY.repLevel` + 1), then 6 months above 95; at 100 the navy defends best against pirates, `repDefence`) |
| Leo | 1 Choisir ses records (hold one) · 2 Élargir la flotte (3 records, `ADVISE.records`; families open records) · 3 Les tenir pour de vrai (5 at once; paper records are taken back) · 4 Six months (hold 5) |
| Viktor | (stages rewritten for the stars, 0.037) 1 Les colis (owner's ask 2026-12-08: parcels are the path's income; `MAFIA.ladder[1].parcel` (2) parcels out of one embargoed city make its gang ★2, or from a shadow home, whose gang is ★2 already, 2 parcels delivered anywhere; explains that a parcel rides on top of the cargo so a contract to the same port pays twice, strict customs pay more and search more, a caught parcel costs at least 3× its pay (`seizureFine`), an old small cargo ship hides well (discretion 4 of 5) while a bulk carrier or tanker (1 or 2 of 5) should keep to lenient customs) · 2 Les services (★3 with a gang: contacts, the three favours) · 3 La première affaire noire (one delivered; a ★3 gang posts a job a month, a week at the shadow home, without showing it, and contacts find more; Viktor says once per star which gang takes you as an associate; ★3 and ★4 kinds; terms fixed when taken, leaving one is free, late costs a mission; two lines, home or elsewhere) · 4 De la famille (★4 in Iran, Venezuela, Russia and North Korea; a catch costs a star) · 5 La liste noire (infamy 80, secret file included; sanctioned cargo `SANCTION.infamy`) · 6 Faire tomber l'ordre des mers à 10 et l'y tenir 6 mois (the gauge, what moves it, why the others push back, the hold; progress = gauge → 10 and countries at ★4) |

Moments (`momentsOf`, spoken once, `again` = re-armed when lost so a restarted clock is announced again), for what the
road does not already say: Max number one in the ranking, `ADVISE.endMonths` (15) months before the end (time-limited
games), a rival at 75 % of a victory and how to block it (once per rival and path, `watch`); Petruța `domSeas` seas held
(`domHold`, the clock starts), 3 months held (`ADVISE.domMonths`); Grace
reputation 100 (`repHold`), 3 months held, « Le Conseil vous donne sa voix » each time the council waits for the player's measure (`councilWaits`, yearly or emergency; `councilAdvice`: a rival that pulled the order down `ADVISE.pullMin` (1) point or more in 12 months → « Chasse aux trafics »; else the rival closest to a victory with a third of its fleet under the inspection threshold → « Inspections dans tous les ports »; else half the player's laden voyages of the last 6 months in useful goods, `ADVISE.charterShare` → « Charte des cargaisons propres »; else the three in one line; the player still picks); Leo the 6-month hold starts (`legendHold`), 3 months held, a record lost
and how to take it back (`recs`); Viktor « Sur la liste » `ADVISE.listedDays` (7) days after the blacklist scene (an informant can point customs at your dark cargo, campaigns against a blacklisted company cost no virtue and never leak: discreet small old cargo ships, parry), once when another eligible shadow company pulls harder than you (« Un autre tire plus fort »), and « Le gros coup » once per big job when the
next one is ready (`bigReady` in `sim/bigjob.js`, `bigSaid` = the `bigNext` already announced; [11](11-grey-black-trade.md)).

Voices (owner's picks 2026-12-07): every line an advisor says is written in its voice; the facts and where to click
stay in each line, progress counts stay plain. Max a pushy broker (« capitaine », money), Petruța few words and silences written « … », rarely
positive, measured, always fair (« Bine » is her biggest praise, kept for the `domSeas` seas held; « Correct. » for less; owner's
pick 2026-12-15), Grace always positive (« bravo », « ça se corrige »), Leo always
talks about himself (« Moi, j'avais… », bragging), Viktor cold, almost never nice, mocking. The three shared tips
have one line per advisor (`VOICE`; no empty-voyage line for Viktor). Every tip opens with what to do, then why
(owner's ask 2026-12-08: « instead of telling you what not to do, tell you what to do »): it never counts your
mistakes. Numbers written as words in a few lines
(« trois voyages sur quatre », « quatre pays », « six mois ») follow `ADVISE.loaded`, `DARK_FLAGS` (`sim/mafia.js`) and `VICTORY`;
Viktor's first stage names the four embargoed countries: rewrite it if those change.

Monthly tip (on the 1st, from the end of the first month, `ADVISE.tipFrom` (1, was 3 before the tips said what to do),
only when a check fires, most useful first, never the same one two months in a row; each says what to do, why, and
where to click): first Viktor's parcel tip (below: an opportunity of the moment); then why trust or virtue fell (owner's rule 2026-12-13, « not saying "improve your virtue" but rather telling them why it's going down and how it can go up »; never from Viktor): it reads last month's causes (`company.standingLast`, the same log as the Office's standing report), takes the score that lost at least `ADVISE.fallMin` (2) points net, names the cause that cost the most (the slow drifts « conduite propre » and « on oublie » are left out, « retour vers votre cible » kept: it is what lowers trust when rivals deliver better), says what that cause is (`FALL_WHY`) and how the score goes back up (`FALL_UP`); one opener per advisor (`VOICE.fall`), the same score and cause at most every `fallEvery` (3) months (`A.said`, `fall:<score>:<cause>`); empty voyages ≥ 30 % of the last 90 days (at least 3 voyages; a
voyage with a hidden parcel counts as laden, trip flag `colis`, also for Max's first stage; owner's ask 2026-12-13, the
empty returns of one-way ships are left out of both, since their contracts already pay the way back: tankers, chemical
tankers, gas carriers, reefers and car carriers, every hold at `BALLAST_HOLD` ≥ `ADVISE.oneWay` (1.3), `oneWay`; their
laden trips still count, and Max's first stage says so; owner's ask the same day, « make sure the player understands
he's not doing something stupid: depending on your ship mix, it can be normal »: the tip names the ships it is about
(cargo ships, bulk carriers, container ships) and ends on the one-way ships coming back empty being normal; and the
first time a one-way ship sails empty (`activityOf` 'lest'), the advisor says once per game, whoever it is, why that is
fine (`VOICE.oneWay`, title « Retour à vide », kept in `A.done.oneWay` across an advisor change)) → the contract count on
each port in Set sail (never from Viktor: his dark jobs are taken with empty holds); the least cost-effective ship since purchase (owner's ask 2026-12-09, the 6-month loss tip flagged ships on long
routes just before their freight was booked): « Rentabilité » = result since purchase, trade cargo on board at cost, per
year, against the price paid (`shipYield` in `sim/core.js`, the same figure as Office › Results › By ship, sort
« Rentabilité »), judged with `ADVISE.yieldShips` (3) ships owned `yieldMonths` (6) months or more, when the worst one
makes less than `yieldShare` (half) of the fleet's median or has lost money since purchase; at most every `yieldEvery`
(6) months, never the same ship twice in a year (`A.said.rent`, `rent:<ship>`); one line per advisor (`VOICE.rent`); a ship under 60 % condition → more breakdowns and detentions, repair; then one per path: Max, cash over 20 %
of net worth with no debt (one more ship; from `FLEET.free` ships, sell a small one and buy a bigger one); Petruța, a sea of yours where a rival already loads `ADVISE.seaThin` (80 %) of your tonnes or more
(`seaChaser`, « Ça ne tient pas »), else, below your cap, the sea closest to flipping to you (`nearSea`, `seaReach`); Grace, the order of the seas under `ORDER.low[0]` (40) (→ emergency aid, a cheating shipper denounced, a port's informant to point customs at a rival's dark cargo; the higher the order, the more premium contracts and the fewer pirates), else oil loaded in the last month (→ useful goods); Leo, a rival within 10 % of one of your (numbered)
records; Viktor, a ship of yours docked in a shady port, or arriving there within `ADVISE.parcelDays` (10) days, with
no parcel aboard while parcels wait there → the best-paid one (destination, pay; read the risk on the offer); last, the
current stage said again with its progress in the title, at most once every `ADVISE.remindMonths` (3) months.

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
that country (`vendettaOf`: no offer comes there); the city is named when it ends. Viktor speaks before the route, so
« La première affaire noire » opening the same day refers back to the cities he just named instead of naming them
again. When the sanctions lift on Iran and Venezuela is announced (`state.embargo.next`, `EMBARGO_LIFT`): the gangs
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
  company and the most advanced rival on that path are (`closeness(...).frac`, below: partial credit inside each step,
  since 2026-12-18; before, the finished steps the rings show, which left a legend plan at 0 % for years).
- **Dans la course** (in the race): no rival more than `COURSE.behind` (10 points of 100) ahead. **En retard** (behind):
  10 to `COURSE.far` (25) points. **Loin derrière** (really behind): more than 25 points, or a rival past `COURSE.alarm`
  75 % (the official warning) while the company is under 50 %.
- Max (« Le plus riche ») has no ring: each company's net worth is pushed to the deadline at the pace of its last
  `COURSE.pace` (12) months (`company.history`, weekly), `COURSE.endless` (36) months ahead in a game with no end;
  under `COURSE.rich` 90 % of the biggest = behind, under 75 % = really behind.
- `lagOn`: the part of the victory where the leader is furthest ahead (the medal's part label). `otherRoad`: another path
  where the company is in the race with at least `COURSE.road` (25 points) on it, the closest one if several; none =
  nothing to suggest.

The advisor's card shows the word of its path under the objective name (`.adv-obj-course`, green / amber / red; never a
number; `advisor.course = { word, path, t }`, judged again at once when the player changes advisor, saved, default in
`fillDefaults`). When the word is « Loin derrière », on a check day, the advisor says so once every `COURSE.say` (6)
months (`A.said.far`), title « Loin derrière », in place of the monthly tip of that month (`farWarning`): who leads, in its
own voice (`VOICE.far[id].open`); « Là où ça coince : » the lagging part; the move for that part (`LAG_MOVE`: one sentence
per part, the move first, then why; a « Tenue » part means the leader already holds its countdown, so the move is how
to slow it, `BLOCK_HOW`; Max's line is how to grow net worth); and, only when `otherRoad` finds one, that path and its
advisor (`VOICE.far[id].road`). Switching stays the player's choice (one free change a month).

The computer leaders read the same judge to change plan: after `COURSE.switchAfter` (2) checks in a row where their plan
fails (« Loin derrière » on it, or more than `COURSE.far` behind the rival closest to any victory, `raceTop`), at most once
every `COURSE.switchEvery` (24) months, to a plan where `otherRoad` finds them in the race, else back to plan A, and
never to a plan the same check would call failing at once (`steer` in `sim/leaders.js`, [16](16-ai.md)). The advisors keep reading one path at a time.

### How close to each victory (`sim/closeness.js`, owner's ask 2026-12-18)

The owner: « do you have any reliable system that is capturing how close from victory a player is? … if legend player is
at 0 records, but is at 90 % from achieving them, he's at 90 % »; for sole master, « all the seas in % and the level of
the player (which is key to actually reach win capability) ». The medals (`victoryProgress`) count finished steps and
stay what the player sees, with the official 75 / 90 % alerts; this second scale gives each step its partial credit and
serves the computer brains, the judge above and the advisor's « En tête » line. Each path is the average of its parts,
0 to 1 (`closeness(state, c, kind)` → `{ frac, parts, … }`):

- **Seul maître à bord**: `seas` = the average of the company's best `VICTORY.domSeas` (5) seas, each in % (held: 100;
  else its 12-month tonnes against what takes the sea, `seaReach`, at most 99); `level` = office level towards the one
  that opens those seas (one sea per level, `seaCap`: level 5, index 4, for five seas), with the share of assets towards the next level (`levelReach`); `hold` = the countdown.
  Having bought out every rival: 1.
- **Compagnie légendaire**: `records` = the average of the best `VICTORY.legendRecords` (5) records, each in % (held: 100;
  free: its value against the threshold; held by another: the better of an honest take, solid share against
  max(steal floor, holder's solid share + 1), and a better number, `recordReach`); `hold`.
- **La plus respectée**: `rep` (reputation from 50 to 100; 1 while the hold runs), `deeds` (best `VICTORY.repDeeds`
  deeds, each at its progress), `level` (towards `VICTORY.repLevel`), `hold`.
- **La flotte fantôme**: `list` (infamy towards the blacklist), `stars` (average ✮ towards ✮4 in the four countries),
  `order` (the gauge from rest towards `VICTORY.shadowOrder`), `hold`, `pull` (`shadowLead`).

`frontRunner` (once per game day) ranks every company by its closest victory. **Who threatens a company** (`threatTo`,
`LEAD_RULE`): the rival closest to any victory, at `front` (0.5) or more, with `ahead` (0.15) over that company's own
closest victory. (First built as « 15 points over every other company »: in the first test games, 2026-12-19, two
companies racing neck and neck never left anyone 15 points ahead, and nobody countered.) The computer brains read it
without the hold part (`beforeClock`, `threatTo(…, true)`, since v0.054): how close a rival is to starting his
countdown, so counters start before it; the advisors keep the whole scale. On the 1st of each month `closenessMonthly` logs each company's closeness per path in
`company.closeLog` (`CLOSE_LOG` 13 entries; `paceOf` reads months to victory at the last 12 months' pace).

### The advisor names who leads (`leadLine`, owner's ask 2026-12-18)

« Your advisor should tell you that this player is currently leading because he sees this »; « no need for the advisor to
point the threshold himself ». On the 1st, when a rival threatens the company (`threatTo`) and it is a new leader or a new path
(`advisor.lead = { key, t }`), at most every `ADVISE.leadEvery` (6) months (`A.said.lead`), the advisor says it, title « En
tête », in place of the monthly tip (one line a month: the « Loin derrière » warning goes first): who and towards which
victory in its own voice (`VOICE.lead`), why in whole sentences (`leadWhy`, one whole sentence per case, singular and plural apart: seas held and the office level; records held;
reputation and deeds; blacklist and family countries; « Son compte à rebours tourne déjà »), then how to slow it
(`BLOCK_HOW`). No closeness number is shown. The advisor's card shows an « En tête » block (the leader's portrait for a
computer leader, its colour otherwise, the victory, the why) above « À freiner », live.

## Balance targets (CLAUDE.md)

Victory roughly around year 10, every path wins sometimes, none always. See the results history in
`CLAUDE.md` (`node tests/victories.test.mjs`).

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Victories (owner's design, "civilization approach"): the time limit still decides if nobody wins.
  Owner's rules for balancing them (2026-12-07): simplify while balancing (remove a rule or move an existing number,
  and say what the player has to learn), and never slow a victory with waiting time (a longer hold, a longer gap
  between buyouts: "the player just has to hold, the gameplay becomes very passive"); a slower path must give the
  leader more to do.
  Sole master on board (« Maître des mers », owner's pick 2026-12-15 after his playtest: « grinding sole master is not
  fun », the net-worth steps of 2026-12-04 scaled with size, so the first company at level 5 bought the smallest rival
  and nobody could catch up): hold 5 of the 7 seas at once, then keep them 12 months (6 until 2026-12-19, owner: « sole
  master needs to hold 12 months. If at any moment the number of controlled seas goes below the expected number, it
  resets »: the hold now matches the seas' 12-month tonnes memory), everyone warned when the clock
  starts, restarted the day it falls under 5 (`sim/seas.js`, mechanics doc 15; 4 seas until 2026-12-19, owner: « 5 seas instead of 4.
  let's go there »). Seven seas since 2026-12-17 (owner's playtest of v0.048:
  « too complicated to follow for a human. There are too many subsets, and you keep losing influence here and there…
  not make the victory easier, just less complex »; before: 8 of the 16 home-port picker regions). Each sea has its own
  port list (Djibouti in the Middle East, owner 2026-12-17; the Far North kept at 6 ports for its climate). A sea with no
  holder goes to the company with more than half of its tonnes over 12 months (a traffic floor of 100 000 t in all);
  local shipowners counted in each sea (200 kt per port a year, v0.050) were taken back the same day (owner 2026-12-19:
  « You keep adding weight on this, making it only worse. the sole master will get there and will benefit from getting
  seas, while other players wont. get it back to 100.000t »: a higher bar to take a sea only helps the biggest fleet,
  and in the test games no rival ever held a sea, so only the leader got the sea advantages); then it stays with
  its holder until another company loads more tonnes there, and passes to that company, never to nobody (« keep while
  first », the option the owner tried 2026-12-17). The score is tonnes loaded (deadweight × fill of a paid laden voyage,
  hold half full, in its load and delivery seas), ships of 5 years or less ×1.5, over 20 years ×0.5; never points by ship
  size (owner 2026-12-17: « this is making people swarm small boats everywhere. We already went through that »). One sea
  per office level (owner's decision 2026-12-16, « regions you can control = office level × 2 », mapped to seven seas):
  the victory needs level 5 (kept when the victory went to 5 seas, owner's pick 2026-12-19). Reigning costs (owner
  2026-12-19: « there's no drawback reigning on seas. Shadow takes risks… Respect will sacrifice money for virtue. legend
  deviate from the best move… we need the sole master to pay in a way or an other the ability to reign on a sea, while
  contesting it should be easier. (maybe a scaling fee?) »): sea dues of 0.5 % of net worth a month per sea beyond the
  first, into each sea's shippers' fund, 90 % of it to whoever takes the sea from its master (« That's a great one »;
  picked over an « overstretched master » whose tonnes would count less the more seas it held). Why the leader held its
  seas against everyone (2026-12-19): a sea passes only to one company that out-loads the holder by itself, the rivals'
  fleets serve their own paths (shadow's dark jobs count nothing), and on v0.050 the computer rivals only defend their
  home sea; the rivals' counter-play is an AI matter (owner: « it's an AI issue »). Dark jobs and parcels count nothing. Buyouts are an optional shortcut; every rival ruined or
  bought still wins at once; blacklisted rivals not counted for that), the most respected (reputation 100: ordinary gains stop at 95,
  each of the first five of nine deeds raises the cap by one; level 3 (owner's pick 2026-12-10, level 4 asked for the
  sole master's 100 M$); then held six months at 100, with 30 days to get back after a fall (`repHoldGrace`),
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
- Advantages of the honours (owner's pick 2026-12-08, "records, deeds and misdeeds should give some kind of rewards or
  capacity"; `sim/perks.js`, table in mechanics doc 15): every deed, record and misdeed gives its holder one advantage
  in its own field, written on the honour before it is earned (`perk` text, « Avantage : … »). A deed's advantage is
  kept for good (except « Le Juste », the one deed that can be lost and won back); a record's or a misdeed's leaves with it, and the news says so. What is already signed stays as signed
  (contract pay and payment outcome, a parcel's pay and discretion step, the length of an embargo mark, a campaign's
  leak and parry price, a yard's delivery date): an advantage changing hands never changes a risk on the way (rule 1).
  A new honour gets its `perk` and its function in `perks.js`, called where the rule is computed so the screen and the
  roll agree. Knobs: `PERKS`. Not measured yet (next full balance check).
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
