# 15 · Levels, honours, victories

Files: `data/offices.js` (`OFFICE_TIERS`), `sim/victory.js` (`VICTORY`, `victoryProgress`,
`levelsDaily`, `victoryDaily`), `sim/honours.js` (`HONOURS`, `DEEDS`, `RECORDS`, `EVIL`, hooks),
UI: `ui/victory.js`, `ui/codex.js`, office art `ui/officepx.js` (pixel room behind the Office panel, `ui/officeroom.js`; `ui/officescene.js` paints the same room in the award and level-up scenes), trophies `ui/trophyart.js`,
scenes `ui/scenes-honours.js` (records, misdeeds) and `ui/scenes-office.js` (new level, blacklist).

## Office levels (company maturity)

| Level | Net worth | Name |
|---|---|---|
| 1 | 0 | Le cagibi du quai |
| 2 | 15 M$ | Le bureau sur le port |
| 3 | 35 M$ | Le siège de la compagnie |
| 4 | 100 M$ | L'étage de direction |
| 5 | 300 M$ | La tour de verre |

Sticky (`company.level` never goes down). Gates: takeovers (they open at level 5, [14](14-rivalry-takeovers.md)), attack
`minLevel`, bank-pressure attack (target ≤ your level), reputation victory (level 4), prospecting
(+0.04 per level). A blacklisted company's office turns ostentatious (`paintOffice` option `shadow`).
A new level plays the elevator scene (`office` in `ui/scenes-office.js`, owner's pick 2026-11-30): the old room slides
down, one floor slab per level gained (and the rooms in between), the new room settles in from above, a brass floor dial
lights the new level, confetti. The office turning ostentatious on the blacklist plays the departure-board scene
(`blacklist`): the room flips tile by tile into its blacklisted version. Brass as on the Office panel's level plate,
no reputation gold, digits only. Details and sound files in [01](01-architecture.md).
In the Office panel's room, records stand in the trophy case, misdeeds on a dark side table and, in the wide room,
deeds lie as small medals in a sloped vitrine, each case with its plaque; hovering any of them shows it large with its
name and line (`ui/officepx.js` `spots` and `plates`, `ui/officeroom.js`).

## Deeds (badges, everyone can earn all 8)

Each of the first five raises both reputation caps by 1 (95 → 100) and both scores by 1, and the trust target by
`TRUST.deed` 3 points (doc 13, bonuses: the reputation path leads with deeds; owner's pick 2026-12-07).

| id | Name | Condition (`HONOURS`) |
|---|---|---|
| aide | Main tendue | 10 aid deliveries on time |
| sanstache | Sans tache | 540 days without stain, ≥ 12 ships, ≥ 150 deliveries in that period |
| fideles | Partenaires fidèles | 14 shippers at loyalty 10 at once |
| alerte | Lanceur d'alerte | 14 shippers denounced |
| mainspropres | Le Juste | 8 years without any dirty act, never any infamy (secret file included) |
| ecole | École de la mer | 16 ships with fully trained crews (6 points since the 6th XP step) |
| merspropres | Mers propres | 4 years without carrying polluting cargo, ≥ 100 deliveries |
| pirates | Corsaire | 12 pirate attacks repelled |

## Records (trophies, one holder; numbered ones can be beaten, a record held on paper is taken back for real)

| id | Name | Threshold |
|---|---|---|
| armada | L'Armada | 26 ships (best fleet) |
| villes | L'ami des villes | 20 city tenders won (`cities`) |
| coup | Le coup de l'année | 20 M$ profit on one voyage (`coup`) |
| ponctuel | Réglé comme une horloge | 320 on-time deliveries in a row |
| glace | Le brise-glace | 30 laden voyages to or from an ice port (`ice`) |
| produits (complete) | Tout ce qui flotte | 15 of 17 goods carried |
| ports (complete) | Toutes les escales | all 66 ports served |
| familles (complete) | La flotte complète | 7 of 10 ship families at once |

**Paper and solid** (owner's idea and pick, 2026-12-06, measured in `docs/balance/reports/2026-12-06-legend-steal/`):
records are never blocked, but cheap ones are fragile. Five records keep a solid part beside their full count
(`solid` on `RECORDS`): L'Armada counts the best fleet of ships kept `HONOURS.solidDays` (90) days
(`best.solidFleet`, from `ship.boughtT`); La flotte complète the families among those ships; Le brise-glace, Tout ce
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
(25 hostile moves), ennemi (first blacklisted, complete), fossoyeur (2 rivals bought or ruined; a ruin needs real spending, see [14](14-rivalry-takeovers.md)).

Counters are updated by hooks: `onDelivered`, `onTradeSale`, `onEmbargoTrade`, `onStain`, `onDirty`,
`onAid`, `onTenderWon`, `onVoyageProfit`, `onIceTrip`, `onDenounce`, `onRepelled`, `onSpill`, `onDarkDone`, `onParcel`,
`onHostile`, `onEliminated`;
checked daily in `honoursDaily` (which also applies clean-conduct virtue).

## Victories (`VICTORY`)

| id | Name | Win when |
|---|---|---|
| domination | Seul maître à bord | three steps (owner's pick 2026-12-04, kept as built after one measured run): 1 buy or ruin one rival (`hon.eliminated`); 2 be worth more than all the counted rivals left, together (`domLead` 1, `dominationLead`); 3 keep that lead 24 months (`domHoldDays` 730, `domHold`). Every counted rival ruined or bought wins at once; a blacklisted rival still standing is not counted (`dominationRivals`) |
| reputation | La plus respectée | reputation 100 with ≥ 5 deeds and level 4, then held 180 days without falling below 95 (`repHold`) |
| legend | Compagnie légendaire | hold 5 of the 8 records at once, then keep them 180 days (`legendHoldDays`, clock `legendHold`, restarts the day one is lost) |
| shadow | La flotte fantôme | 7 years on the blacklist, ≥ 16 ships, a dark job completed from each embargoed country (IR, VE, RU, KP) |

- Progress (`victoryProgress`) = mean of parts. Domination has three parts while a counted rival stands:
  « Premier rachat » (done once the company has bought a rival, or ruined one: a bankruptcy is credited to the rival
  that spent the most on hostile moves against it within the year, if that reaches `HONOURS.ruin` of the victim's
  highest net worth that year, `ruinedBy` / `onEliminated`, [14](14-rivalry-takeovers.md); before that, the size gauge toward the rival closest to
  buyable, `sizeGauge`: 0 at its size, 1 at 2.5×, bounded by the road to level 5 = net worth / 300 M$, capped 99 %;
  0 for a company that cannot buy, blacklisted or a computer company that is not a conqueror: it can only ruin),
  « Numéro un » (own net worth / the counted rivals' net worths added up, negative ones as zero; done when strictly
  ahead) and « Tenue » (days held / 730). So 67 % = both steps done, 75 % = 6 months held, 90 % = 17 months.
- The number-one clock (`victoryDaily`): it starts the day steps 1 and 2 are both true (`domHold = { since, told }`)
  and restarts from zero the day the lead is lost (strict, no floor; `victoryMarks.domination` is cleared so the
  75 % and 90 % alerts fire again). Rule 1: when it starts, a news item and a note to every human (the leader: keep
  it 24 months; the others: how to stop it, the rivals together must overtake it again); a restart within 90 days
  (`domRetell`, `domTold`) is not announced twice; when an announced clock is lost, everyone is told. The important
  notifications keep a line with the victory date while a clock runs (`ui/alerts.js`).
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
  has no first buyout unless one of its attacks ruined a rival). `aiTarget` (plots) aims non-conqueror attacks at any
  rival at 60 % of a victory: a leader one step from its clock is already a target.
- Shadow fleet: the ships part counts only once the company is on the blacklist (a big honest fleet is not a shadow fleet).
- Alerts at 75 % and 90 % to every human (rule 1); domination's say how many months are held and left. Everyone sees
  everyone's progress on the four medal buttons under the side rail (`.vic-rail`, `data-victory`; 🚩 domination,
  🌟 reputation, 🏆 legend, 🗡 shadow; `updateVictoryRail` in `main.js`, once per game day): a progress ring
  (halo at 75 %, breathing at 90 %) and a red dot when a rival reaches 75 % (beating at 90 %). A medal opens
  panel `victory` (`ui/victory.js`) with tab `course` plus, per path: domination → `concurrents` (takeovers,
  attacks, parries) and `classement`; reputation → `hauts-faits`; legend → `records`; shadow → `mefaits`.
- Victories can be switched off per game (`settings.victories`); the time limit decides otherwise
  (ranking by net worth). The first victory ends the game (`state.victoryClaimed`, `state.over`).

## Balance targets (CLAUDE.md)

Victory roughly around year 10, every path wins sometimes, none always. See the results history in
`CLAUDE.md` (`node tests/victories.test.mjs`).
