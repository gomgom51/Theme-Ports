# 09 · Sea risks: incidents, inspections, insurance, pollution, piracy, patrols, weather, crew brawls in port

Every major setback here is shown before departure (rule 1): `incidents.riskProfile/voyageRisk`,
`inspectionOdds`, `pollution.worstCase` (with the fragile-coast line), the hull ban (`pollution.hullBanned`), `piracy.piracyRisk`, `patrols.patrolRisk`,
`shady.sanctionRisk`. Precision of incident estimates depends on crew level (`ui/risk.js`); contract
facts (insurance threshold, strict ports) are always shown.

## Incidents (`sim/incidents.js`)

Per sea hour: `p = INCIDENT_BASE (0.0016/day)/24 × RISK.incidents × crew safety × ageRisk × weatherRisk × (kind weights with
equipment and defects / plain kind weights)` (`incidentRate`)

```
ageRisk(age)        = 1 + age/30
weatherRisk(force)  = force ≥ 8 ? 1 + 0.9 × (force − 7) : 1
```

Kind weights, each × the logbook's `odds` for that kind (`defectOdds`, [07](07-ships-crew-equipment.md) « defects
logbook »): machine `4 + age/8`; fire 1 (×equip); collision 2.5 near coast / 0.4; grounding 2 near coast; leak 0.4
(× `iceLeak` near a seasonal port); heavy weather 5 (laden, force ≥ 8; × `boxes` for containers, × `wet` for dry holds);
reefer failure 2 (laden reefer); list (`gite`) 0.8 and black-out 0.8 only through a defect that causes them
(`newKindOdds`). "Near coast" = within 150 nm of departure or arrival. A clean ship runs at the plain weights; the old
condition multiplier (`wearRisk`) only remains to judge a listing known by its % alone (AI). A drawn incident may be
claimed by a defect that causes it (`causeOf`): that defect tells the story (`DEFECTS[id].text`) and takes the damage
first; the condition points lost become defects of the part hit (`incidentDamage`).
The onboard workshop (`atelier`, equip `fix` 0.5, owner's pick 2026-12-13) halves the cost, condition lost and
delay of `machine` and `voie_eau` once rolled (the draw itself is unchanged), and its `fire` / `fireSink` cut fires.

| Kind | Cost (× √(gt/5000)) | Condition | Delay | Cargo damage | Trust | Severe |
|---|---|---|---|---|---|---|
| machine | 20–60 k | 1–4 | 12–72 h | — | — | no |
| incendie | 80–300 k | 8–25 | 24–72 h | 10–40 % | — | yes |
| abordage | 100–500 k | 6–20 | 18–48 h | 0–20 % | −2 | yes |
| echouement | 50 k + 1.5–4 % of new price | 10–30 | 48–144 h | 0–25 % | −2 | yes |
| voie_eau | 40–150 k | 10–20 | 24–48 h | 10–30 % | — | yes |
| gros_temps | 10–40 k | 2–6 | — | 5–30 % | — | force ≥ 10 |
| froid | 15–50 k | 0–2 | — | 10–40 % | — | no |
| gite | 10–40 k | 0–3 | 12–36 h | 0–5 % | — | no |
| blackout | 10–40 k | 0–3 | 6–18 h | 5–20 % (reefer) | — | no |

Severe incidents with polluting cargo spill 1–8 % (grounding 3–15 %). Severe → sinking chance
`0.024 × RISK.sinking × crew safety × (1 + ((100−cond)/40)²) × (force ≥ 10 ? 2 : 1)` (fire × equip `fireSink`).

## Sinking (`game.sink`)

Two roads to the bottom: a severe incident (formula above, any condition, more likely on a worn hull), or a storm on a
hull below 22 % in force ≥ 10 (`game.js`, chance 0.4 % × (force − 9) per hour). The Chantier tab states both in its
thresholds line.

Spill of 40–100 % of cargo plus bunker fuel; hull insurance if seaworthy at departure; contract
cargo → shipper claims 25 % of cargo value (P&I pays all but a 50–300 k$ deductible if covered);
traded cargo refunded at the plan's cargo rate; trust −10 (contract) −5; wreck on the map; cargo loan
becomes debt; contract removed.

The wreck (`leaveWreck`: `{id, lon, lat, name, type, t, cid, by, byT}`, also for a ship lost on an iceberg) keeps her number: any company may dive
for it ([11](11-grey-black-trade.md) « A dead ship's number »).

## Port-state inspection and detention

- Threshold `inspectionThreshold(age)` = 55 (62 if > 20 y): `WORN` in `sim/incidents.js`, written from it on the port page and in the guide. Above it: never inspected.
- Single-hull tankers (`singleHull`, vieux pétrolier) without a reinforced hull: at every strict-flag call, 49 %
  chance of a check (`HULL_CHECK`): fine `max(250 k, 12 × gt)`, doubled at Valdez, Le Havre and Yokohama, trust −3, stain; shown before the contract and the
  departure (`hullLine` in `ui/risk.js`).
- Fake survey certificate (`ship.fakeCert`, bought in an embargoed country, see [07](07-ships-crew-equipment.md)): at every
  strict-flag call, 15 % chance it is found (`certRisk`, `SURVEY.fake`): detention for a real survey at 1.25 × the price,
  fine `max(200 k, 10 × gt)`, trust −3, stain; shown before the contract and the departure (`certLine`).
- `inspect = min(0.95, RISK.inspections × (strict ? min(0.95, 0.3 + gap/50) : min(0.5, 0.06 + gap/150)) × inspectVirtueK × order)`
  (order of the seas of the departure day, × 0.6 to × 1.4, [10](10-world-events.md));
  inspectors immobilise the ship only for a 🏛 defect in its logbook, or for any serious defect while the council
  measure « Inspections dans tous les ports » is on (`holdingDefects`, `holdSerious`, owner's picks 2026-12-19):
  `detainIfInspected` is 1 with one, 0 without (« remarques » only). Strict flags: NL DE FR GR US CA JP AU KR SG.
  Image ports (NL DE FR CA AU SG JP) scale inspection by virtue (×1.3 at 0 … ×0.6 at 100).
- Detention (« immobilisé », owner's word 2026-12-19): fine `(30–120 k) × √(gt/5000)`, trust −3, stain, and the forced
  repair of the defects that held it (`detentionWork`, `DETENTION`): at the port yard × `yard` 1.25 + `hours` 48 h; in a
  port without a yard a flown-in team fixes the 🏛 defects at a medium yard's price ×
  `DEFECT.team` 2, time × `team` 1.5. A defect neither can fix stays in the logbook. The forced jobs are paid at once and
  run on their own (busy state `'détention'`, `ship.repairJobs`). The ship may be sold on the spot, or more defects ticked
  at the port yard while held (owner's pick 2026-11-30, `heldForRepair` / `repairQuote` in `actions.js`): priced like a
  repair right after release and extending the detention by that time; jobs already paid are never priced twice. The
  logbook sits in the ship's "En cours" and "Chantier" tabs; also open while a detained ship is still unloading. The ship
  sheet and the notifications warn of any 🏛 defect before a strict call (rule 1).
- Inspection with only remarks: no cost.
- A **State cargo** ([10](10-world-events.md)) is inspected for sure at its port of arrival, whatever the ship's condition; it is held
  only for the defects noted before the signature (`stateHolding`), at the usual detention price (`stateBill` on its card).

## Insurance (`sim/insurance.js`)

Company-wide plan (`company.insurance`), premium per ship per day = `shipValue × rate / 365` (× 1.3 to × 0.85 with the order of the seas of the day, [10](10-world-events.md)).

| Plan | rate/yr | hull | P&I (claims, pollution) | traded cargo |
|---|---|---|---|---|
| complete | 1.2 % | 80 % | yes (deductible) | 70 % |
| coque | 0.6 % | 60 % | no | 0 |
| aucune | 0 | 0 | no | 0 |

Nothing is paid if the ship left port below `SEAWORTHY` (40) condition.

## Pollution (`sim/pollution.js`)

Pollution tonnes = cargo qty × `GOODS.pollution` × share × equip `spill` (+ 80 % of bunker fuel when sinking). Ignored
under 50 t. Cost = tonnes × 600 $ × factor: open sea 0.15, near a coast 0.6 (`COAST_FACTOR`: within `NEAR_COAST_NM`
150 nm of the departure or arrival port, `incidents.coastPort`, the same distance that makes collisions and groundings
likelier), fragile coast 3. Insured (P&I, seaworthy): deductible `clamp(5 %, 100 k, 5 M)`; else up to
`1500 × gt × max(1, factor)`. Virtue −(2 + liability/10 M$), max −20; stain; spill marker on the map.

**Fragile coasts** (owner's design 2026-11-30, replacing the 18 green reef zones, which changed about one spill per
150 tanker-years and offered no choice): 12 ports carry `fragile` (the coast's name) in `data/ports.js`: Le Havre,
Marseille, Genoa, Piraeus, Gdańsk, Yokohama, Auckland, Cartagena, Valdez, Churchill, Sabetta, Prudhoe Bay (not the big
oil hubs Houston, Dubai, Port Klang, so the rule does not tax most tanker trade). A spill within 150 nm of one of them,
on the way in or out (`FRAGILE`):
- clean-up × 3 and virtue −30 (the largest single hit in the game);
- the city closes its port for a year to **the polluter's** tankers without a reinforced hull, and to nobody else's
  (owner's call 2026-12-01, "sanction only the companies at fault": a port-wide closure punished every tanker company
  for someone else's spill). `company.hullBans[port]` = end time, `startHullBan(state, company, port)`, extended if
  already closed; `hullBanShip` = ship with a `liquide` or `chimique` hold and no `double_coque`: no new departure
  there (`planVoyage`), no contract from or to it (`checkContract`), no purchase there (`buyCargo`, and the AI's trade
  options skip it). Ships already under way arrive and unload, a contract signed before still sails there (rule 1).
  `endHullBans` reopens the port in the news, naming the company. Saves from before (version 3) give a running
  closure to the company of the last spill at that port and lift a foreign tanker's one (`STEPS[4]` in
  `sim/migrations.js`);
- if the ship left port below 40 % (not seaworthy), the country also bans the polluter's ships for 365 days
  (`company.bans`, checked by `planVoyage` and `checkContract`).
- an outside tanker's spill (owner's pick 2026-11-30) fouls a fragile coast about once every four years (owner's
  call: once a year was too often): a world event drawn apart from the others (`OUTSIDE_SPILL` in `sim/events.js`,
  [10](10-world-events.md)). No company is at fault, so nothing closes and nobody loses virtue; the news reminds
  tanker owners of the rule.
The world's news states the facts; the owner's own message (owner's call) says plainly it is their ship ("Votre … a causé
une marée noire"), the clean-up and who pays, the virtue lost, that the closed port turns away their unreinforced
tankers and that a reinforced hull lets them back in, and the country ban if the ship was not seaworthy. In the
pollution scene the figures stand out in boxes (owner's ask; `spillReport` in `ui/risk.js` from the note's `spill` data,
`.spill-stats`): pollutants, what you pay (red), virtue (the box in the virtue colour `--virtue` with 💚, the lost points in
red like every loss) and the closed port with its end date; the toast keeps the plain sentence.
Shown before the decision: the contract card (`fragileLine`), the departure line (`riskLines`, worst case at the most
fragile end of the trip), the port card (a "Côte fragile" line; a 🐦 line during a ban: the oiled seagull, owner's idea, drawn in the icon font), the important notifications of the company at fault while it owns a tanker that could be turned away (🐦), and on
its map a thin slate-grey line under the city's name during its ban (other companies see none), the gull and "Marée noire" on a slate tag on hover
(`ui/portmarks.js`); every fragile-coast port always has a thin green line there, and on hover a green tag with "Côte fragile" and a coral: the green and the coral of the reefs' reserve flag (owner's ask 2026-12-23, `coral` in `ui/mapflag.js`). Gas carriers and bulk carriers are never turned away (fertiliser still
counts for the spill itself).

**Coral reefs** (owner's picks 2026-12-23, `data/reefs.js`, `sim/reefs.js`; they had left the game on 2026-11-30 because they
offered no choice): six zones, the Red Sea, the Great Barrier Reef, the Bahamas, the Mayan reef, the Maldives and the Coral
Triangle. The map draws the polygon the simulation reads. Two rules (« both rules on reefs sound great ») and one way to act:
- **ships with a draught over 12 m go around them** by themselves (`REEF.draft`, real draught `shipDraft`; not the Red Sea,
  `open`: there is no other way). The detour is in the distance, days and fuel shown ([08](08-voyages-routing-ice.md));
- **a spill on a reef** costs what it costs on a fragile coast (clean-up × 3, virtue −30), closes no port, and the reef turns
  **grey for two years** (`REEF.years`, `hurtReef`; hit again, the count starts again). Near a fragile port too, both rules apply;
- **the world hurts one too**, about every three years (`REEF.perDay`, [10](10-world-events.md)): a heat wave, or a foreign
  tanker. Nobody is punished;
- **replanting** (« maybe investing in replanting can grant virtue points »): the first company to do it gains virtue, and the
  reef has its colours back in six months (`REEF.heal`). Either pay `REEF.pay` (4 M$, `payReef`, virtue +8 `REEF.payVirtue`, at
  once), or carry young corals: an unpaid aid contract (manufactured goods, `openReefAid` in `sim/dark.js`, `charity.reef`) to the port
  next to the reef (`port`: Jeddah, Sydney, Houston, Veracruz, Colombo, Jakarta), virtue +6 like any aid on time. Late, the reef
  is replanted without virtue. While a ship carries corals nobody can pay (`payBlock`). Under six months from its end, the reef
  heals alone and nothing is offered (`replantEnd`). A computer company of the virtuous leaning with four times the price in
  cash pays too, one chance in 45 a day (`REEF.ai`).
`state.reefs[id]` = `{ t, until, by, cause: 'maree' | 'chaleur' | 'etranger', helped, call }`, deleted once healed (`reefsDaily`).
Shown before the decision (rule 1), in `ui/reefs.js`: the contract tile (`reefLine`) and the departure box (the reefs crossed,
−30 virtue, two years grey in `riskLines`; the extra miles in `reefDetour`); on the map, always, the lagoon and its flag. A
click on the flag opens the reef's window: its state, the two ways to replant, its two rules. For 35 days (`REEF.call`) a grey
reef also has an opportunity card, until a ship carries the corals (`reefOpen`, [06](06-trade-tenders-finance.md)). The pollution scene gets a « Récif blanchi » box.
Not balance-tested: 4 M$, +8 and « every three years » are first guesses, told to the owner as such.

## Piracy (`sim/piracy.js`)

Zones are polygons (`poly`, lon/lat) drawn where attacks really happen: the map draws the same outline, smoothed
(closed Catmull-Rom spline), as dark water that fades into the sea around the limit (`ui/mapzones.js`,
[01](01-architecture.md)), and `piracyZoneAt` tests a point against the polygon, so the risk follows the drawn shape (rule 1). `lon`/`lat` only place the pirate flag. Zones: aden (rate 1.6 %/day,
strength 2–7), guinee (1.4 %, 3–8), malacca (0.33 %, 1–4), sulu (0.64 %, 2–5), venezuela (0.52 %, 1–4). The rates
were raised when the old circles became polygons so the average exposure over every port-to-port route stays the same
(the polygons are tighter: fewer miles inside); ports inside a zone did not change (Djibouti, Lagos, Tema, Singapore,
Port Klang, Puerto La Cruz). A rival's « paid pirates » are now one flavour of a hit of « Frapper ses affaires » under the table (a booked loss,
no attack roll, [14](14-rivalry-takeovers.md)); they no longer change the rate or the strength. The order of the seas
of the departure day multiplies the rate (× 2 at 0, × 1 from 60 up: owner's pick 2026-12-09, a well-kept sea no longer
cuts pirates, [10](10-world-events.md)); the deed « Corsaire » is attacked half as often (`piratesK` on the zone's rate,
in the departure risk and the hourly roll, [15](15-victories-honours.md)).

**Pirates follow the tension** (owner's pick 2026-12-09, `PIRACY` in `sim/piracy.js`):
- Four dormant zones wake when the order of the seas falls under their `wake`: Canal du Mozambique (0.6 %/day,
  strength 2–5) and Mer de Chine méridionale (0.5 %, 1–4) under 40, Golfe du Bengale (0.4 %, 1–3) and Côtes d'Haïti
  (0.6 %, 2–5) under 25. `zoneOn(z, p)`: a zone with no `wake` is always on.
- Boosts (`state.piracy.boosts`, `boostPiracy(state, zones, k, days, wake)`): the world event « Vague de piraterie »
  (`pirates`, weight 2, about once a year) multiplies one active zone by `PIRACY.wave.k` 2.5 for 28–56 days, or, with
  odds `wakeShare` 0.4, wakes a dormant zone for that time; a recession raises every zone × 1.5 for 90 days, a drought
  Aden and Guinea × 1.5 for 60 days ([10](10-world-events.md)). The map turns a boosted zone blood red, more so for a wave (× 2.5) than for a recession (× 1.5).
- **Around a port nobody helped** (owner's pick 2026-12-22, [06](06-trade-tenders-finance.md) « Follow-ups »; `PORT_PIRATES`): an aid
  call left without any ship twice brings pirates within 100 nm of the port (`portZone`, « Au large de … », strength 1–4) for a
  year. The rate is set so that crossing the circle once at 14 knots carries a 5 % risk (slower: a bit more); a ship passing
  close by without calling crosses it too. After `SEQUEL.pirates.spread` (180) days without aid the nearest zone within 900 nm wakes,
  or is × 1.5 if it is always on (`regionZone`). Any aid delivered to the port, even late, drives them away at once; one such
  contract always waits on the port's page (`openRelief`). The map paints the circle in the same dark water, cut by the coast; a ship in that
  port, or on its way there, has an important notification. A ship already at sea keeps the risk of its departure day. The same circle comes
  around the three ports of « Le grenier vide » when nobody filled the granary by 31 August ([19](19-trident.md)).
- **Supplied, or cleaned by the navy** (owner's pick 2026-12-28, [10](10-world-events.md) « Pirates against the navy »): a boost with `by` (the
  company that supplies them) wakes the zone and sets it to × `PIRACY.supply.k` 2.5 for `days` 45, never on top of another wave (the stronger
  counts); that company's ships are spared, even already at sea, and it gets `ransom` 20 % of the ransoms (`ship.hijacked.by`). A cleaned zone
  (`state.piracy.quiet[zone]`, `quietAt`) has no pirate at all for 180 days, the pirates around a port next to it included; the pirate wave
  event never picks it.
- `piracyNow(state)` = `{ v, k, woke, ports, off }` (order, zone multipliers, zones woken by an event, ports ringed by pirates, `off`: zones without any
  pirate, or spared for that ship; `zonesNow` lists the zones on); a voyage keeps the one of its
  departure day (`voyage.pirates`, rule 1), and a standing order calls rather than sail into a boosted or newly woken
  zone, or a port ringed by pirates (`routeOk` in `sim/orders.js`, `routeFlags` `:boost` in `sim/routeflags.js`).
- Reputation fights back: from `PIRACY.repFrom` 60, reputation adds up to `repDef` 0.5 defence (at 100) to the boarding
  and the fight on board (`repDefence`, inside `crew` in `phaseValues`), a small bonus that replaces the old cut of the rate.

Three phases, each `p = clamp(0.2 + 0.18 × (def − att), 0.05, 0.95)`; the first success repels:
(Boarding and the fight on board also get the reputation bonus `repDefence`.)
- approach: def `max(0, (speed − 13)/2.5) + lookouts`, att `s/3` (modern navigation's +0.7 left with the item, 2026-12-13;
  lookouts: + `FIGHTERS.look` 2 with Combattants at rank 2 or more, `lookout` in `sim/crew.js`, owner's pick 2026-12-21;
  the phase's text then says the lookouts spotted the boats)
- boarding: def `wire 1.6 + crew×0.5 + combat`, att `s/2.2` (the wire of the anti-piracy protection fitted at a yard: `wired`; combat crews no longer put up their own since 2026-12-21)
- fight on board: def `guards 4 + crew×0.5 + combat`, att `s/1.6` (guards hired for this voyage at departure, `voyage.guards`,
  `GUARDS` in `sim/piracy.js`: 5 000 $ a day in pirate zones, 3 days at least, [07](07-ships-crew-equipment.md))

**Danger convoys** ([10](10-world-events.md)): the pirates of the contract's zone wait for that cargo, even in a zone asleep
(`piracyNow(state, ship)`, `convoyOf`). Its odds replace the zone's rate: `ORDER.jobs.convoy.odds` (1 in 3) over the whole crossing,
whatever the speed, the gauge or a wave, × `piratesK`; spread mile by mile (`convoyHazard`, `voyage.convoyNm`), one attack at
most, not counted for « Corsaire ». The fight and what a boarding costs are the ordinary ones (`ransomFor`, `boardedCost`).

The departure's pirate line (`piracyLine` in `ui/piracy.js`) gives the odds with the guards ticked or not, the
guards' tick box with the repel chance before → after, and in a yard port the button that fits the protection there.

Failure: with the anti-piracy protection (`citadel`) → looting (40–140 k × size, 3–12 % of general/box/reefer/vehicle cargo,
12–36 h); without → **hijack**: ransom `clamp(10 % ship value + 2 % cargo value, 150 k, 9 M)` (`PIRACY.ask`), trust −3.
She is held until the ransom is paid, however long (`sailHour` pushes `stalledUntil` back each hour; until v0.115 she sailed on after a year).
Once the ransom is paid, the release is announced in the news when the ship sails again (`voyage.released`).
Choice (rule 2): pay (free in 3–7 days) or negotiate (55 %, 30–60 days, trust −3 more): `PIRACY.release`, `deal`, `dealDays`;
the window shows the exact negotiated price (`dealPrice`). AI pays.
Repelled attacks count for the "Corsaire" deed. With Combattants at rank 3 (`repelBounty`), a repelled attack also pays
an insurers' bonus of `FIGHTERS.reward` 60 % of a looting draw (`LOOT` 40–140 k × size), booked under « Sinistres,
amendes et indemnités », in the news line, the ship log and the battle report. Only for an insured ship (owner's call
2026-12-05: `coverage(company, voyage.startCond).hull > 0`, so no plan or a ship that sailed under `SEAWORTHY` gets
none); the battle report then says « pas de prime des assureurs : navire non assuré ».

## Coastguard patrols (`sim/patrols.js`)

Only ships carrying a parcel. Zones: 200 nm around every enforcing-country port (rate 0.12/day) and
the Caribbean anti-drug zone (0.18/day); × equip `sanction`. Phases: evade
`clamp(0.12 + 0.05 × (speed − 14) + brouilleur 0.2, 0.05, 0.8)`, hidden
`clamp(1 − 0.75 × concealFactor, 0.05, 0.9)`, the same hull, crew, hiding places and Smugglers skill as at port customs
([11](11-grey-black-trade.md)); the skill counts at sea since 2027-01-01 (owner's yes: its text said « hidden parcels are found 12 % less often », and
only customs read it). The step of « Le passeur » stays for port customs only. Caught: the parcel fine of a port (`seizureFine`: the pay for the first catch of the year, 3 × after, 500 k$ at least, [11](11-grey-black-trade.md)),
virtue −5 then −15 (`SEIZURE`), ship stalled 10–25 days.

On screen (`ui/notes-ships.js`, note `patrol` with its `report`): every outcome is a toast with a "Le contrôle" button
(`showPatrol` in `ui/piracy.js`: the phases and the result). With films on (☰ → Scènes), a seizure also plays the
`patrol` scene (seal), and a search that finds nothing plays `searched` (owner's pick, 2026-11-29): the real ship as
the launch leaves, a shutter cut to a close-up on deck where the crew bursts out laughing (person() figures at 3×, no
faces, the laugh in the motion), and the parcel winks from the fire locker. An evaded check stays a toast.

## Weather (`sim/events.js`)

11 storm zones with season, area, force, drift, radius, life, daily rate (winter Atlantic, North
Sea gales, Atlantic hurricanes, western Caribbean hurricanes (Aug–Oct, the ones that reach the Gulf of Mexico and close
Houston about every 2–3 years; the Atlantic ones recurve north before it), typhoons, Bay of Bengal and South Indian
cyclones, Roaring Forties, North Pacific, Mistral, Cape storms). Storms drift hourly (tropical ones recurve):
`stepStorm` is the hour's move, without randomness, so `sim/hurricanes.js` forecasts a storm exactly by stepping a copy.
`stormForceAt(s, lon, lat, t)` gives one storm's Beaufort force at a point, `weatherAt(state, lon, lat, skip)` the
strongest (4 by default; ramps up/down over the first and last `STORM_RAMP` (18) hours of a storm's life, and the map shows it, [10](10-world-events.md); `skip` = storms a ship goes around).
Force affects speed, fuel, wear, cargo damage, incident rate, sinking. Hurricanes/typhoons/cyclones
of force ≥ 11 reaching a port trigger aid contracts ([10](10-world-events.md)).

### Hurricanes: go around or cross (`sim/hurricanes.js`, owner's pick 2026-12-14)

"Hurricanes barely matter": crossing one cost a few hull points. Now a tropical storm (`isTropical`: Ouragan, Typhon,
Cyclone) of force ≥ `HURRICANE.force` (10) whose force-10 winds will lie on a ship's route within `look` (24) hours of
sailing makes the ship choose (`hurricaneHour`, every sea hour before the ship moves; `stormAhead` steps the storm and
the ship hour by hour). A ship already inside force 10 when the storm is first seen has no choice: the ordinary storm
rules below apply.

- **Go around** (`avoid`): the faster of a detour on the real sea (`Router.detour` in `sim/routing.js`: a weighted
  search on the 0.5° grid, each cell `1 + avoidK × (1 − d/radius)` near the forecast track of the eye, land and canals
  not on the route forbidden, rejoining the route `rejoin` (120) miles after the storm; the ship's route becomes
  `voyage.path`, cached by `ctx.shipRoute`) or waiting for the storm to pass (`voyage.waitStorm`, up to `waitMax` 96 h,
  idle burn). No damage: the storm is skipped by `weatherAt` for this ship. The delay counts on contracts.
- **Cross** (`cross`): 80 % of the speed in the storm (`speed`) instead of the force slowdown, no hourly storm wear and no
  ordinary storm cargo roll; once, on entering force 10 (`crossingHit`): hull −(F − 8) × [3, 5] points (`hull`; × 1.5
  under 50 % condition, `worn`/`wornK`), cargo damaged by (F − 8) × [4, 8] % for containers and vehicles, half for
  general cargo, heavy lifts and reefers, (F − 8) × [0, 1.25] % for bulk, liquid and gas (`cargo`). F is the force the
  window showed. Incident odds (`weatherRisk`) and the storm sinking roll under 22 % are unchanged.
- **The window** (`ui/hurricane.js`, rule 1) opens at the bottom right of the screen (owner's pick 2026-12-31, after trying
  the middle; at the top left before), over the page if one is open, so the map stays free. The map frames the whole route
  and its detour beside the window (`frameBeside`, `ui/beside.js`); when the route is too long to fit, the ship and the
  storm stay in view and the rest runs off. It gives both options with time, fuel, the contract (on time / late, penalty
  on hover), hull before → after, cargo share, serious-accident and sinking odds (`stormOdds` in `sim/incidents.js`), and a
  red line when the hull could fall under `STORM_SINK_BELOW` (22 %). The game pauses; the ship holds position until you
  answer. Closed without answering, it keeps waiting (voyage tab button « Contourner ou traverser ? », important
  notification); if the storm reaches it meanwhile, it crosses. While one of your ships faces the storm (to decide,
  going around, waiting or crossing), « En ce moment » shows a chip « Ouragan · force N » listing each ship's choice
  (`ui/worldnow.js`).
- **Kept choice, per ship** (`ship.hurricane`: null / 'avoid' / 'cross'; ship sheet → Équipage → Décisions, or the
  window's box): the crew decides alone, and asks again if crossing could bring the hull under 22 %, or if the detour
  makes a contract late that crossing would deliver on time (`keptStands`). A note says what it did.
- **Captain at the helm** 🧭 and **rivals** pick the cheaper (`crewPick`, `costs`: repairs, cargo, fuel, late penalty,
  ship days at `dayShare` of the new price, sinking and serious-accident odds; never crossing if the hull could fall
  under 22 %). The Gambler style (`flambeur`) counts crossing damage at `gambler` (60 %).

Knobs: `HURRICANE` in `sim/hurricanes.js`.

## Crew brawls in port (`sim/brawl.js`)

(A won brawl is also the harbour fight stunt of the Legend, [15](15-victories-honours.md): the rules below did not change for it, owner
2026-12-28, « i'm advising against the change of the rules for the fights ». `rivalDocks` lists the ports where rival crews are docked.)

Owner's idea and rules (2026-12-14; the numbers below are his pick « Build as proposed »). Ships of two rival companies
docked in the same port can brawl on the quay. A small speed bump (rule 1: no warning before docking), never a major setback.

- **When** (`brawlDaily`, in `daily` after `bigDaily`): each day, each port where ships of at least two companies are
  docked and able to brawl rolls `BRAWL.chance` 2 %; on a hit, one ship is picked at random among them, then one of
  another company. At most one brawl per port per day. Estimate, not measured: about 3 a year involving an 8-ship fleet.
- **Who can brawl** (`canBrawl`): docked with the crew aboard: waiting, loading, unloading or under repair (`BUSY_OK`).
  Not at sea, laid up, detained (or about to be), seized, hijacked, held, hiring a crew, recovering, on a yard job, nor a
  bankrupt company's ship. A ship that brawled sits out `BRAWL.rest` 30 days (`ship.brawlT`), so a loser kept at the
  quay is not beaten twice.
- **Who wins** (`brawlWinner`, owner's order): more Combattants points (`rank(ship, 'combat')`), then the higher crew
  level (`ship.crew`: basic < advanced < elite training < vieux briscards), then more XP points (`pointsEarned`), then the
  bigger ship (`SHIP_TYPES[type].dwt`), then a coin toss. Rivals hardly ever train Combattants (`aiPriority` in
  `sim/crew.js`: third choice for general cargo ships only), so one point already wins most brawls against them.
- **Winner**: `BRAWL.trust` +1 trust (`changeTrust`, source « bagarres gagnées »).
- **Loser** (`laidLow`): `BRAWL.days` 2 days more in port. Loading, unloading or repairs end 2 days later; a waiting ship
  rests (`busyWhat` `'convalescence'`, map tag « L'équipage se remet d'une bagarre » (orange with the cycle icon, like a reactivation: the crew comes back aboard), counted as stopped in the
  timesheet; when it ends: « Le X a son équipage remis sur pied à … », an `idle` note); a planned departure waits. The
  contract on board (loading or unloading) gets the same 2 days on its `deadline`, so a brawl never makes a delivery
  late. City tenders, cargo loans and dark jobs keep their dates.
- **Seen**: rival against rival, same rules, only in each ship's log (no news). When a player's ship is involved: a
  `brawl` note `{won, by, port, shipId, rivalShipId}` (the text says what decided it: « Vos combattants ont fait la
  différence », « Pas de chance »…), a `fleet` news item, both ship logs. `ui/notes.js` plays the `brawl` film
  (`brawlSceneOpts`: variant `win` / `lose`, `rival` ship and its colour, `port`, `by`) when `SCENES.brawl` exists and
  ☰ → Scènes → « Bagarres d'équipage » is on (`KEYS.brawlScenes`, `brawlScenesOn`); otherwise a
  toast (orange when lost). The film itself is drawn by the scenes thread.
- **Easter eggs** (owner's ask 2026-12-14, `fighter` / `eggBrawl`): a player's ship whose captain is « Goku » or
  « Vegeta » (`fight` in `data/eggs.js`) always picks a fight. In a port where it can brawl next to a ship of another
  company, the brawl happens that day without the 2 % roll, and a coin toss decides it (the note says « Votre capitaine ne
  refuse jamais une bagarre… »); the 30-day rest still applies, so about one brawl per call once a month. Goku always
  beats Vegeta when both can brawl in the same port (`beats`), even two ships of the same fleet: then no trust, one note
  for both (« … entre deux navires de votre flotte »), Vegeta's ship stays the 2 days. A port without such a captain keeps
  exactly the old roll (rivals' games unchanged). The captains' voices (start line, Ichigo's on a win, Vegeta's revenge on
  a loss) are in `brawlVoices`, `ui/eggs.js` (doc 01, `eggs.js`).
