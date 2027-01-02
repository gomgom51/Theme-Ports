# 11 · Grey and black trade, gangs, blacklist

Files: `sim/shady.js` (embargo, parcels, customs), `sim/bribe.js` (the customs bribe), `sim/gangstars.js` (gang cities, a company's star), `sim/cover.js` (the first catch hushed up by the Mafia), `sim/dark.js` (gangs, dark jobs, seizures,
aftermath, charity), `sim/mafia.js` (stars, contacts, favours, the partnership), `sim/shadow.js` (blacklist), `sim/bigjob.js` (the blacklisted company's yearly big job),
`sim/patrols.js`, `data/sanctions.js`, UI: `ui/shady.js`, `ui/dark.js`, `ui/bigjob.js`. Intended strength (CLAUDE.md): small general cargo ships are the
best tools for grey and black trade (`CONCEALMENT`, `darkCapable`).

## Grey: embargo trade and sanctions

**Two lists** (owner's pick 2026-12-09): `EMBARGOED` (data/sanctions.js) is the base list of four countries; the
embargo in force today is `embargoOn(flag)` (`isEmbargoed` in `sim/shady.js`, `isEmbargoedPort` in `economy.js`).
When the order of the seas holds at 75+ for 6 months, Iran and Venezuela are lifted (`LIFTABLE`, `state.embargo`,
`EMBARGO_LIFT` in `sim/events.js`, [10](10-world-events.md)): no mark, fine, embargo contract, market distortion,
tender ban, auction ban or sanctioned cargo for them. The base list keeps the gangs (`darkPort`), the shadow ports and
their perks, the shadow lender and the shadow victory's four countries. A contract keeps the embargo status it was
signed with (`c.embargo`: a mark only if it was signed under embargo, rule 1).

- Trading with an embargoed country (buy, sell, contract from/to; not a cargo loan from its lenders since 2027-01-02) calls
  `taintShip`: `ship.taint = {t, port, value, days}` (value accumulates) for `TAINT_DAYS` 365; the length is stored on
  the mark (`days`, `taintEnd`; until 2026-12-20 the holder of « Briseur d'embargo » got 182 days, its advantage is now
  the blacklist pass below, [15](15-victories-honours.md)). Also counts
  toward the "Briseur d'embargo" misdeed and marks a dirty act (`onDirty`).
  A marked ship wears a red EMBARGO stamp next to its name (ship sheet header, fleet list;
  `embargoStamp` in `ui/shady.js`); unmarked ships never show it.
- **The fine on hover** (owner's ask 2026-12-31, drawn card picked 2027-01-02, `embargoFine` in `ui/embargofine.js`): pointing at the stamp, at
  the ⚖ of a contract or at the ⚖ line of a trade card opens a small card: the fine in large (today's, then the one with this deal when the
  ship is already marked; « le minimum » / « le maximum » at the floor and the ceiling), the odds, the flags of the enforcing countries
  (every port too while the council's « Chasse aux trafics » is announced or runs), and until when. What a deal adds to the marked value:
  a contract's freight, once at loading and once at delivery, so twice between two embargoed ports (`contractMark`); for goods, the whole
  purchase and the whole sale made under embargo, not the profit (`mark` in `tradeSlider`). The window below counts the same way.
  Goods bought in an embargoed port for a clean one have the line too, « Achat sous embargo : … » (owner's yes 2027-01-02: nothing said it for a
  ship already marked), and so does a dubious lot sold there (`dubiousBuyCard`), whose purchase marks the ship without the window below.
  Two more since his next yes (2027-01-02), `embargoLine` in `ui/panel-ship-kit.js`: the card of the goods on board when they can be sold in an embargoed
  port, and each « Charger » key of a warehouse in an embargoed home port (ship's tabs and port page), which marks the ship without the window below.
  A cargo loan from the lenders of an embargoed port no longer adds its amount on top of the goods it pays for (owner's pick 2027-01-02): the card is
  always the whole count. The « Briseur d'embargo » misdeed counts the same value, so it no longer counts the loan either.
- Why do it: embargoed ports pay imports ×1.08, sell exports ×0.95 (thin markets move fast),
  freight ×1.25, generous cargo loans (LTV 0.9 at 30 %), dark jobs, oil contracts during the refinery crisis. Selling
  there again and again with a profit brings in the city's gang (« The partnership » below, 2026-12-21).
- Arriving in an **enforcing** port with active taint: 35 % at rest, 10 % to 55 % with the order of the seas of the departure day ([10](10-world-events.md), `orderK('sanction')` × equip `sanction`, the
  transponder halves it) → fine `clamp(25 % × taint value, 500 k, 12 M)` (× 0.7 if the company's
  flag is not enforcing; `SANCTION` = `share`, `min`, `max`, `offFlag`, read by `sanctionFine` and `sanctionK` in `sim/shady.js`), virtue −`SANCTION_VIRTUE` (8), stain, taint cleared, AI avoids embargo for a year.
  `sanctionPreview` / `sanctionRisk` show odds and fine before trading and before departure. The window before an embargo
  contract or trade (`embargoOk` in `ui/panel-ship-kit.js`, 2026-12-22) puts « Vous gagnez » and « Vous risquez, pendant N mois »
  side by side, then the virtue at stake (never said before). The fine is said as a minimum (« amende minimum 1,88 M$ », owner
  2026-12-24, « just add minimum, hover to know more »): it grows with every later embargo deal of the ship while the mark
  lasts, up to the ceiling, where the word goes away; the hover gives the share, the floor, the ceiling and that a paid fine clears the mark. For goods you buy yourself, it comes before the purchase, for the
  port aimed at ([06](06-trade-tenders-finance.md)).
- Scene (owner's pick 2026-12-07, A "the hearing"): the embargo fines (this one and traced
  papers; the gap in the track went with the transponder switch on 2026-12-13) pass `fine` on their `sanction` note and play scene `sanction` (`ui/scenes.js`, `sanctionGavel`): a marble
  courtroom under navy banners with the gold balance (the map's ⚖ embargo icon), the ship's file with a small red
  stamp, a gavel that falls three times, and a third of the gold coins flies off at each blow; how much gold there is
  follows the fine (`finePile`: 150 k$ a few coins, 12 M$ the whole table). The single-hull check also uses kind
  `sanction` but has no fine field, so it keeps its toast only. No wood panelling, green banknotes or black car: those
  belong to the banker, the richest-company victory and the gangs.

### Transponder always on (owner's pick 2026-12-13: « we need a simplification on the transponder »)

The « discreet » transponder (`brouilleur`) works as soon as it is fitted: no switch, no off state, no collision malus,
and the gap in the track (switching it at sea, `GAP`, `trackGap`, the Voyage tab's switch card) is gone with the switch.
It halves the embargo fine odds and the coastguard odds (equip `sanction`) and adds 0.2 to patrol evasion. The three
small general cargo ships still come with it; ships of 2030 and later have a sealed transponder and can't take it.
Old saves drop `equipOff` and `trackGap` on load.

### Rewritten papers (owner's pick 2026-11-30: removing the stamp must be imperfect and risky)

`PAPERS` in `sim/shady.js` (`share 0.03, min 100 k, hours 48, trace 0.05, fineK 1.5, held 30, virtue −10`, `rate`),
`papersQuote` / `papersRate` / `buyPapers` / `papersRisk` / `checkPapers`; UI card « 🕴 Papiers
réécrits » at the top of the Contracts tab (`papersCard` in `ui/shady.js`). La Mafia home port
([03](03-home-ports.md)): papers bought at home are never traced (`papers.home`), half price in the big version (`mafiaPapers`).

- In any `SHADY_PORTS` port, a stamped ship (active taint) can have its papers rewritten by the local gang, 48 h at the
  quay (`busyWhat 'papiers réécrits'`, `discret` book). The player picks the new name (a free name in the port's language
  is suggested; `fleetName` avoids a duplicate in the fleet). The taint is cleared and kept in `ship.papers {t, port,
  until, fine, taint, oldName}`. Counts as a grey act (`onDirty`). Refused for a blacklisted company (useless: its ports
  stay closed).
- **Price** (owner's pick 2026-12-18): `share` 3 % of the ship's value today (`shipValue`: model, age, condition, ship
  market), at least `min` 100 k$, × the gang's going rate (`papersRate`), × the Mafia's friendship (`mafiaFriend` in
  `sim/mafia.js`), × the Mafia home perk. Never explained on screen: the gang only says « Crois-moi : c'est le
  meilleur prix que tu trouveras. » The fine at stake stays shown next to it.
- **Going rate** (`PAPERS.rate`, `papersRate`): each gang its own, from `low` 0.7 to `high` 1.3 on three swells
  (`waves`, periods 23 / 11 / 5 days), and in each `block` of 20 days a `spike` chance (35 %) of a 3–8-day surge
  multiplying it up to ×1.8–×3.5 (`peak`). Reproducible noise (`rand01` in `sim/util.js`: game seed, port, day), so
  nothing is saved and the game's random stream is untouched. Over a year: median ≈ 1, never under 0.7, above 1.6 about
  6 % of the time, peaks near ×4. Shown in words (bas, habituel, élevé, en flambée) on the card and on the page of every
  shady port, each gang telling only its own price (owner's pick 2026-12-18: other ports' prices are never shared,
  « what kind of Mafia would do that? »).
- **Mafia's friendship** (`MAFIA.friend`): one point per star above ✮1, all gang cities together, plus one per set of
  papers bought in the last 365 days (`company.papersT`, dates); Client from 1 point (−10 %), Ami from 3 (−20 %),
  Famille from 6 (−30 %), everywhere. The level's word shows as a tag on the card (« 🕴 Ami »), never its discount.
- Imperfect: the IMO number never changes. Until the original mark's end (`until`), every arrival in an enforcing port
  rolls `trace` 5 % (the transponder does not help: it is the papers, not the position). Traced (owner's pick
  2026-12-18): fine = the fine at stake when bought × 1.5, ship held `held` 30 days (`busyWhat 'saisie'`, unloading
  waits), virtue −10, stain, news naming the old name; then the ship is clean: no stamp, no trail (`ship.taint` and
  `ship.papers` cleared). No RNG is drawn when a ship has no papers (random streams unchanged).
- **Order of the seas** (owner's pick 2026-12-18, `ORDER.moves`, [10](10-world-events.md)): a ship taking the stamp
  (`taintShip`, not when already stamped) ▼0.5 (`stamp`), papers bought ▼1 (`papers`), full weight from the first time
  (no repetition ramp), nothing for a blacklisted company.
- Simple (owner's call 2026-11-30): only a stamped ship can buy papers, so a stamp and papers never coexist. At the end
  of the original mark everything is forgotten: no stamp, no trace, no line, and the new name is the ship's name for good
  (`papersActive` returns null; `checkPapers` clears the record at the next arrival). New trade with an embargoed
  country makes the papers fall off: `taintShip` stamps the ship again with the old trail's value folded in
  (`markedValue`, also used by `sanctionPreview` and the AI's `embargoCost`), said in the trade confirm window.
- Shown (rule 1): the confirm window (price, days, the gang's line, then the trace odds, consequence, end date and what
  happens after as a small « * » line at the bottom, just before paying), the same
  red EMBARGO stamp next to the name with a paper strip stuck across it (`.embargo-stamp.papered`, torn edges, « Totalement
  réglo ! » / "Totally Legit!" written in ink on it, owner's wink, `.papers-strip`; the risk sentence on hover, `embargoStamp`), a header line and a departure line when the destination
  enforces sanctions (`shadyLines`), and an important notification while sailing to one (`alerts.js`).

### A dead ship's number (`sim/deadship.js`, `DEADSHIP` in `data/sanctions.js`; owner's ask 2026-12-31)

One step above rewritten papers: a gang welds the IMO number of a ship that no longer exists onto a marked ship. The stamp, or the trail of
rewritten papers, is **gone for good**: no trace, no new name. A new embargo deal marks her again from zero. Card under Rewritten papers
(`deadCard` in `ui/deadship.js`), in every gang port, so the way to unlock it is read before it is needed.

- **The number comes first** (`company.deadNumbers`, kept until used). It must come from a ship of the same broker's kind (`sameKind`,
  `sim/crewmove.js`: general cargo, bulk, tanker, gas, container, special). Two ways:
  - **Break up a ship of yours** in Karachi or Chittagong (`ports`), key « Démolir » beside « Vendre » on the Navire tab (`scrapButton` in
    `ui/sellship.js`, `sellShip(…, { scrap })`): the beach pays her steel only (`scrapValue`), her crew and the goodbye film go as in a sale.
    The window gives the broker's price beside the steel's.
  - **Dive on a wreck** (`state.wrecks`), yours or a rival's: the cross on the map (`ui/mapwrecks.js`: name under the pointer, a click opens
    `wreckWindow`; paler once taken). A ship leaves her route ([08](08-voyages-routing-ice.md) « Through a point at sea »), stays `dive` 48 h above
    and brings the plate up. One number per wreck: the first ship **to arrive** takes it (`w.by`), one that comes too late sails on without
    stopping. The plate aboard, a note `dive` plays the film of the dive (`ui/bigdive.js`). Days, fuel, a late contract and the pirates of the new road are shown beside each ship at sea before « Y plonger »; a docked
    ship chooses with her destination (a tick in « Appareiller », `wreckTick`, whose risk lines then count the new road). Refused
    (`diveWhy`): dark cargo or hidden parcels aboard, another point at sea ahead, a stop for the Trident under way ([19](19-trident.md)), a road that cannot be interrupted, a ship held. More than `off` 40
    miles away because of a hurricane: no dive, the wreck stays free. No depth limit: the game holds no sea depth.
- **The weld** (`deadQuote`, `buyDeadNumber`): Karachi or Chittagong, once every `days` 365 per company (`company.deadShipT`), not
  blacklisted, `hours` 48 at the quay (`busyWhat 'soudure'`), `discret` book. **Price = rewritten papers' price** (`papersCost`): the real cost
  is the ship given up or the days lost. A grey act (`onDirty`), and the compass moves like papers (`papers`).
- **On screen**: the reason it is closed in one line (wrong port, date it opens again, number missing with the two ways and a button per free
  wreck). Paid, the welding torch cuts the EMBARGO stamp off for eight seconds, cash drawer included (`ui/torchcut.js`, timed on
  `sons/chalumeau.mp3`); the virtue harp waits for the end (`audio.holdSeq`), and closing the panel stops the sound.
- News: a dive starts one rumour (« des plongeurs ont été vus au-dessus de l'épave du … »), which never says who.
- Computer companies: [16](16-ai.md) 2d.

## Black: discreet parcels

**The fine at your size** (owner's pick 2026-12-09, "baby companies can die going on this path too soon"; `FINE_SHARE`
in `sim/shady.js`): an offer whose fine (`seizureFine`) is at least `show` 10 % of the company's assets says so
(`fineShareLine`, ui/shady.js), in red from `sink` 25 % (« une prise peut la couler »), and Viktor's parcel tip warns
past `sink`. The rival AI skips a parcel whose fine passes `sink` × its assets, or whose caught odds for that ship and
crew (customs, concealment, crew, patrol) × fine pass `expect` 3 % (`takeParcel`, ai.js).

- Offers in each `SHADY_PORTS` port (≤ 2, ≤ 3 at a company's shadow home), 40 %/day when empty,
  15 % otherwise; destinations weighted toward strict customs. Pay
  `120 k + 3.2 M × customs^1.5 × U(0.7, 1.3) + 150 k × nm/5000`; deadline `days × 1.6 + 6`; offer
  expires in 5–14 days. A hidden `nature` (60 % nothing, else fake notes, drugs, arms, medicines).
- Spontaneous proposal when accepting a contract: 35 % in shady ports, 15 % in corrupt ports, 4 %
  elsewhere; same destination; 30 % "insist". The window ("Une proposition discrète", `maybeProposeParcel` in
  `ui/shady.js`) shows the crew's smuggler picture (🥷, the Contrebandiers skill) large left of the text, scenes on
  or off (owner's pick 2026-11-30); with films on (☰ → Scènes), the dusk quay scene `offer` (man in a long coat) plays first
  (not before "Il insiste"). The dark-job window ("Une « vraie » affaire", `darkOfferDialog` in `ui/dark.js`)
  shows the same picture. With films on, it is preceded by scene `deal` (`ui/scenes.js`, owner's design
  2026-11-30, a big moment): wide night shot of the real ship, a black car brings the boss (black hat, amber band like
  the map's gang marker) and 3 goons to the gangway, cut to a close-up, the captain pictures a small parcel (bubble,
  1 s), then a big truck rolls in from the right (the job is a whole truckload) while the two right-hand henchmen step aside to let it park (owner's pick 2026-12-08; it used to stop behind them). Both `offer` and `deal` close on their own after one play of their animation and the decision window opens (`next` in `showScene`, owner's pick 2026-12-07). The heading of the « Offres discrètes » tab (below) carries the same smuggler seal at full size (owner's pick 2026-12-02, was 🤫).
- **Their own tab** (owner's pick 2026-12-24, `ui/shady.js`): offers left the bottom of the Contracts tab. On the ship sheet, on
  the informant's row, the same cream button (parcel offers stay on paper, dark and gold mean the Mafia: owner's pick
  2026-11-29), « Offres discrètes disponibles ici » (`offersLink`, with their number from two up) opens the
  tab « Offres discrètes » (`offersTab`), after Appareiller. Both exist only while there is something to show (`hasOffersTab`:
  offers at this port, or a parcel just taken here), never for a ship with a sealed transponder; the button needs a player at
  the helm and an idle ship. The tab: the ship's discretion once at the top, then one card per offer with the destination on
  a cardboard tag, the search odds and the customs' severity, the pay, what a catch costs, the deadline and the button
  « Cacher à bord », a wooden plank with a hatch; the parcel is lifted out of the picture (`STOW_MS`). Taken: that card shows it in
  the hold, tagged « ✓ caché à bord », and the others are greyed but for their 🔒 line, « Un seul colis à la fois ».
  The films show that same parcel, from the offer to the handover or the customs find (owner's pick 2026-12-24, next point).
- **The parcels** (`ui/parcelart.js`, pixel art): eight packages (box, crate, trunk, suitcase, bag, keg, rug, gift), three sizes
  that follow the pay (under 450 k$, under 800 k$, more) and three colours, in front of an alley, a quay or a shed at night,
  then the hold. Package and colour come from the destination and the deadline, which the offer keeps once on board. The
  picture never reads `nature`: nothing on screen may tell what is inside. Sizes are true to one another (owner's pick
  2026-12-25, « Real sizes », after « these are not all at the same scale » about the films): the gift and the suitcase have
  their own smaller drawings on the cards (`card` beside `box` in `KINDS`, about half and two thirds of the others' scale),
  so the best-paid gift is about as big as the smallest keg; the small ones stand on a dustbin, a bollard or a stool
  (`STANDS`, `raised`) to be seen in the lamplight.
- **The parcel in the films** (`ui/bigparcel.js`; owner, 2026-12-24: « you cannot keep a barrel in hand. these are not all at the
  same scale »): every package has its real size next to a man of 1.75 m (`REAL`, per kind and size) and its way of travelling
  (`wayOf`): box, crate, trunk, suitcase, bag and keg stand on the ground (a hand on the lid, a hand truck, a café trolley under
  its cloth, a scooter's trailer, the taxi's door), the rug goes on a shoulder, only the gift fits in a hand. It holds for the five
  offers, the five handovers and the three searches (`customs`, `patrol`, `searched`). The notes `paid`, `customs`, `detention`
  and the patrol's `report` carry `offer` (`parcelTrace` in `sim/shady.js`: destination, deadline, pay, never `nature`), from which
  `parcelLook` finds the package again. A note without it (older save, a ship confiscated by the courts) plays the film with the
  plain brown box (`parcel` in `ui/bigmob.js`).
- **« It never happened »** (`hushed` in `ui/scenes.js`, `ui/bighush.js`; owner, 2026-12-24: « this calls for a video », then « The phone
  call »): the film of a first catch that the Mafia hushes up, wherever it was made (quay, patrol, drop at sea). The officer is about to
  stamp the fine, the red phone rings, one word (the gang's emblem, `variant` = its country), he eats the report and keeps the goods:
  the price of his silence, they never go back to the gang. Then the debt: your cap in the hat man's black book, one pencil stroke.
  `o.parcel` shows the parcel found, `o.cargo` (the dark job's kind) a package that fits it (`CARGO`); people and a strike show none.
- At **every** arrival with a parcel (`contrabandOnArrival`):
  `detectionChance = customsLevel(flag) × concealFactor(ship) × (own shadow home ? 0.3 : 1) × (an officer knows you ? 0.5 : 1)`, with
  `concealFactor = CONCEALMENT[type] × crewDiscretion × equip conceal × skillConceal`; a rival's tip-off
  raises it to ≥ 0.8. The player sees `concealFactor` as a 5-step scale (`concealLevel`, steps 0.3 / 0.5 /
  0.7 / 1.0: voyant … insoupçonnable) with its sources (hull, hiding places, crew, smuggling rank) on every
  parcel offer, spontaneous proposal and dark job (`concealEl` in `ui/shiproles.js`); the broker shows the
  hull's level as a pro. The holder of the misdeed « Le passeur » gains one step on that scale at port customs
  (`stepUp`: the factor slides one step down, 0.3 → 0.18 at the top; sea patrols unchanged). The step is taken with the
  cargo: `cargoSteps` gives the holder's step on an offer and the step frozen on `contraband.steps` / `dark.steps` once
  loaded, so a misdeed lost on the way changes nothing on board ([15](15-victories-honours.md)). The holder of « Menace mondiale »
  (« Le couteau dans le bureau » until 2026-12-20) is paid 15 % more by the gangs (`gangPay`: at the offer for a dark job or a quay proposal, at loading for
  a parcel of the pool; the fine, a multiple of the pay, follows).
  - Found → fine, ship held 10–25 days (`PARCEL_HOLD` in `sim/shady.js`, written from it on screen), virtue, stain. **The first catch
    of each year is light** (`SEIZURE`, owner's pick 2026-12-25): fine = the pay (`first.k` 1) and virtue −5; the next ones until
    1 January cost 3 × the pay and −15 (`next`), never under 500 k$ (`min`) either way. `firstCatch(state, company)` reads
    `company.parcelCaught`, the date of the last catch (`seizureFine(pay, first)`, `seizureVirtue(first)`); quay, patrol and drop at sea share it.
    A catch hushed up by the Mafia (`COVER`, below) does not count, unless its bill comes due. Parcels only: dark jobs keep their own
    fine. The Offres discrètes tab says the rule once above the offers (`lightLine`), and each card gives the fine of the day (rule 1).
    In a corrupt port
    (`canBribe`: corruption above `BRIBE.from` 0.15, and nobody there refused you within the year) a human chooses: pay, or
    **bribe** (below). The answer
    is due by the end of the hold (`case.until`, shown in the window and on the alert; « Décider plus tard » closes the
    window); the days already waited count toward the hold. With no answer, `caseDue` (`game.portHour`) takes the fine
    that day and closes the case (until v0.061 the ship left free after 60 days and the fine never came; owner,
    2026-12-22: « there's a need to fix this »).
  - **The bribe** (`sim/bribe.js`, every number in `BRIBE`; owner's pick 2026-12-23): three envelopes, odds worked out at the
    moment you answer, always written on the envelope.
    - Odds = the country (`corruption`, 0 to 85 %) + the order of the seas (+15 points at 0, 0 at 60, −20 at 100) − 15 points
      during a « Chasse aux trafics » (from its announcement) + 10 points per star with that city's gang (`starAt`, in
      the leaf module `sim/gangstars.js`), kept between 5 and 90 %.
    - Envelope: thin 20 % of the fine, −10 points; usual 35 %; fat 65 %, +20 points. An envelope that costs more for
      no better odds is greyed (« Rien de plus à gagner »).
    - Accepted: virtue −2, out in 12 h. An officer knows you for `days` 365: at that port customs find your parcels and dark
      cargo half as often (`officerK` in `detectionChance`), and the price is × 1.25 per arrangement already made. Each new
      arrangement starts the year again; once the year is over the price starts from the beginning.
    - Refused: fine × 1.5, days × 1.5, virtue −5 on top of the seizure's (`caseVirtue`: −5 or −15), and nobody there takes your money for a year:
      a parcel found in that port is then fined at once, as in a strict port.
    - Order of the seas above `lostAt` 75: the officers who knew you are replaced (a note says so) and none can be won. A ship
      already sailing there keeps the halved search until it arrives (`ship.officer`, rule 1).
    - Saved in `company.customs[port]`: `{until, n}` or `{until, no: true}`; `bribeDaily` clears what is over.
    - On screen: the window (`openCase`, ui/shady.js) gives the odds, the reasons (exact points on hover) and what a yes and
      a no change; the port page and the risk lines of a parcel or dark job say when an officer knows you or refused you.
    - Expert players bribe when the best envelope costs less on average than the fine (`bestBribe`, `brains/base.js`); the
      reputation expert never does. Rival companies have no choice window: they are fined.
    - NOT balance-tested: the numbers are first guesses.
  - At destination → paid in cash (`discret` book), "Le passeur" counter, shadow lender quota,
    a mission for the gang of the origin port if it is a dark port (`onMission(…, 'parcel')`, Mafia stars below), possible
    aftermath news (70 % if not "nothing"). Found, a parcel from a dark port erases one mission there (`loseMission`).
  - Late → parcel thrown overboard, no pay.
- Patrols at sea (see [09](09-sea-risks.md)). Jettison is always possible (clears a tip-off).
- **Cash in hand, no receipt** (owner's pick 2026-12-03, `ui/parcelpay.js`, display only: the money is booked at
  delivery as before). The « paid » film has five handovers (owner's picks 2026-12-08 and 2026-12-23, "one of the most recurring videos"), drawn at random and never the same twice in a row (`PAID` and `nextPaid` in `ui/scenes.js`, films in `ui/bigdark.js` and `ui/bigmeet.js`): the night quay, a café terrace, a scooter, a taxi, the hooded go-between of the bar. The offer before it has five films too (`OFFER`, `nextOffer`; `ui/bigmeet.js`, `ui/bigoffers.js`): the go-between under his street lamp, a newspaper with two holes, a frogman at the end of the fishing line, a granny's pram, a hand through the porthole; all end on the captain who looks at the parcel, then at you. A delivered parcel opens (its "paid" scene plays afterwards as a [small film](01-architecture.md#small-films), or before when the player keeps films in the center) a greasy scrap of paper instead of the
  contract receipt: « ~~Reçu~~ Pas de reçu », a crossed-out cover story (the contents stay unknown), the agreed sum,
  a scribbled signature and a thumbprint where the seal would be. One button, « Empocher, brûler le papier »: the
  paper burns away to a match and a catching flame (`burn`, `sons/papier-brule.mp3`, the owner's « lighting a fire »,
  2026-12-10), then the cash register as it finishes (`BURN_MS` − 0.1 s = 0.8 s). A delivered dark job opens a kraft envelope « pour le capitaine » in the dark
  Mafia window (wax drop with no crest, « Empocher l'enveloppe »): the window closes, a banknote counter runs (`count`,
  `sons/billets-comptes.mp3`, the owner's pick 2026-12-10), then the cash register as the count stops (`COUNT_MS`, 0.95 s). No infamy, no group name shown. ☰ → Scènes
  → « Paie discrète : en main propre / message » goes back to the old money message (`KEYS.parcelPay`).

## Gangs and dark jobs (`dark.js`)

**The shadow network** (owner's pick 2026-12-09, after « very clunky for humans, and hard to play »; design doc
https://claude.ai/artifact/6rrTTXTQGhdt54FB5b6tP6, option B): every port of an embargoed country has a gang, jobs
wait on a board you can see and plan around, and saying no costs nothing.

- Dark ports = embargoed ∩ `SHADY_PORTS` (`darkPorts()`, read lazily): bandar_abbas, puerto_la_cruz, novorossiysk,
  ust_luga, vladivostok, nampo, murmansk, sabetta. The four Russian ones joined with invented gangs (`GANGS` in
  `data/sanctions.js`: la Confrérie du Chenal, la Bande de la Kola, la Meute de Yamal, la Fraternité de la Corne d'Or,
  names open to the owner's change); they also get parcels. They keep their home perk (winter port, seafaring nation):
  `portKind` gives 'ombre' only to an embargoed shady port with no other perk.
- **Mafia stars** (`sim/mafia.js`, owner's picks 2026-12-10, « 4 levels of trust per city »; proposal
  https://claude.ai/artifact/2iWzMPSCUponSjuHHytSBp): each gang rates each company from ★1 to ★4 (`company.mafia[port] =
  { lv, p: { parcel, favour, dark, any }, taken }`, `starAt`; 0 = unknown): ★1 Coursier, ★2 Homme de confiance, ★3 Associé, ★4 De la
  famille (`STAR_NAMES`). On screen the gang star is silver with a purple outline: drawn with its digit inside in cards
  and on the map (`ui/mafiastar.js`), and in running text the glyph ✮ followed by the level (« ✮3 », icon `etoile_mafia`
  in `tools/icons/more.mjs`, owner's ask 2026-12-11), never ★, which stays the gold reputation star. A star climbs when the missions of the current star are done (`MAFIA.ladder`, counters reset):
  ★1→★2 two parcels from that city; ★2→★3 two favours and a parcel; ★3→★4 three dark jobs, a favour and a parcel
  (`onMission`). The shadow home starts at ★2 (`MAFIA.home`). Getting caught steps back: a parcel found erases one mission
  (`loseMission`), a dark job, sanctioned cargo, VIP or big job found costs a star (`loseStar`, never under ★1, nor under
  ★2 at home), except at ★3 (`MAFIA.keep`, owner's pick 2026-12-24): the star stays and only the missions toward ★4 start
  over (a note says so). An envelope not brought back, or a star paid in the war room, still costs it. **A star taken by a rival**
  (« Faire tomber un contact », `loseStar` with `taken`, kept on the gang's entry as `taken: 3`) comes back after `MAFIA.regain` (2) missions
  for that gang, of any kind (parcel, favour, dark job), instead of the five of the ladder (owner's pick 2026-12-26). `ladderOf` then
  returns `need: { any: 2 }`; the gang's card says « missions au choix 0/2 », and the contacts bring a favour as often as when one is missing.
  Lost again by its own fault, it asks for the whole ladder; caught by customs in between, the two missions start over. Each star changes note `gangLevel` {port, flag, from, to}
  (a toast with scenes off; else the `gangLevel` film, `ui/biggang.js`, variant `IR-3` / `IR-down-3`; one country look
  each (`ui/bigabroad.js`: Iran, Venezuela, Russia for its five cities, North Korea), one boss in a fedora everywhere; ★2 he hands you a
  phone, you both nod, and the last picture is the phone with a hat for wallpaper; ★3 he brings you to a bigger boss (types, never real
  people) who pours your drink and nods, eyes closed (« subtle works better »); ★4 a rite per country around the gang's emblem (owner's
  picks 2026-12-23, `ui/bigmade.js`, `ui/bigmarks.js`): Russia, the ring with a wolf's head to kiss, cut on the hits of
  Clement's song « The Brother's Oath » (`RI` in `bigmade.js`, `musique/etoile-russe.mp3`; his method, 2026-12-23: Suno scores the
  silent film, then the film is recut to follow the music exactly); Iran, blood on a small ship whose
  sail is a sabre, cut on « Ceremonial Resolve » (`OA`, `musique/etoile-iran.mp3`); North Korea, the snake tattooed round your anchor, cut on the beats of Clement's song « The Solemn Vow » (`IN`,
  `musique/etoile-coree.mp3`); these songs play instead of the projector and the cash register (doc [01](01-architecture.md));
  Venezuela, blood from the machete and the jaguar in the sun, cut on « Dawn Call » (`SU`, `musique/etoile-venezuela.mp3`) (hence its gang's name, « la Cofradía del Jaguar », Faro Rojo until
  v0.102: « Latinos will rarely take a building as an emblem »); a star
  lost: the boss turns his back and leaves, the star cracks); an AI reaching ★4 makes the news.
- **A star without a mission**: whoever sells Viktor's crate gets one star with the gang of its choice, and whoever sails the council's confidential cargo to a gang one with that gang (`grantStar`, [19](19-trident.md)).
- **Perks, cumulative** (`STAR_PERKS`): ★2 a step towards the Mafia's friendship, cheaper rewritten papers everywhere
  (each star above ★1 is a friendship point, `mafiaFriend`, see Rewritten papers); in that city, ★3 a late job brings no grudge (`forgives` in `lateGrudge`); ★4 customs
  never search the company's ships there (`untouchable` in `detectionChance`, `darkDetect`, `hideoutOdds`). War room ties:
  +`MAFIA.ties` 5 % on the loss of « Frapper ses affaires » under the table per star above ★1, all gangs together, cap `MAFIA.tiesMax` 80 % (`mafiaTies`,
  [14](14-rivalry-takeovers.md)).
- **The first catch, hushed up** (`COVER` in `sim/cover.js`, owner's pick 2026-12-24): from its first star with any gang (`star` 1), a company is
  covered ONCE per game. The first parcel or dark cargo found on one of its ships, by customs (`contrabandOnArrival`,
  `darkCaught`, the yearly big job too), by a patrol at sea (`patrolHour`) or by the coast guard at an offshore drop (`darkDrop`),
  is hushed up (`hushUp`): no fine, no bail, no virtue lost, no infamy, secret file kept secret, no star or mission lost, order of the
  seas unmoved, no news, the ship sails on. Only the goods and their pay are lost. In return the company owes one job to any gang (`onMission`:
  a parcel from a gang city delivered, a favour, a dark job) within `days` 90 days (`coverPaid`); if not, the bill comes (`coverDaily`):
  the fine it was spared, plus the bail for a dark cargo, and the virtue (15 for a parcel, `DARK.caughtVirtue` 25 for a dark cargo).
  Infamy, star and order of the seas do not come back with the bill. Never covered, and never using the cover up: the embargo fine of a
  marked ship, and a VIP passenger. A friend of Viktor's, won at the Trident (`favour`, `spare` in `sim/trident/favour.js`, [19](19-trident.md)), is used
  first and leaves the cover whole. Every company, computers included; a computer does not take more risk because of it.
  `company.cover` = null, then { t, until, port (the gang), bill, virtue, end: null / 'paid' / 'late', endT }; a save from before still has its cover.
  The gang named is the one that gave the goods if it knows you, else the one with the most stars (`coverGang`).
  On screen (rule 1, `ui/cover.js`): the line « Première prise : la Mafia l'étouffe », with what comes back if the job is not done, beside
  every search risk: once above the parcel cards of the « Offres discrètes » tab (it covers the company, not one parcel), in the spontaneous
  offer, Appareiller (once, even with a parcel and a dark cargo aboard), dark job and big job windows; the state of the cover on the gang's card and on the Shadow Fleet page (covered, job owed, or
  how to get it), the job owed with its date and its bill in the important notifications (urgent in the last 30 days). Note `hushed`, step
  'ready' (first star ever), 'found' (the film `SCENES.hushed` when it exists, else a toast), 'paid', 'late' (a loss: time stops).
- **Activate your contacts** (from ★2, `MAFIA.contactsFrom`; card « Vos contacts » at the top of the Contracts tab of a ship
  docked in a gang city, `contactsCard` in `ui/mafia.js`, the gang's star, the three perks, what the next star needs and the
  button, disabled with its reason): a ship at the quay, holds empty, no order, once per call (`contactsWhy`) waits
  `MAFIA.contacts.days` 1–6 days, half at home (`busyWhat 'contacts'`, cancellable for free, `stopWait`). Then 3 in 4
  (`found`) a mission for that company alone (`resolveContacts`): at ★2 a favour; at ★3 a ★3 job (a favour 1 in 3 while one
  is still missing); at ★4 a ★4 job 1 in 3, else ★3. A job goes on the company's own board (`company.darkBoard[port]`,
  `mine: true`, « Rien que pour vous »); everything found is kept `keep` 7 days. Note `contacts` {found, what, jobId |
  favourId}: toast or the `contacts` film (`ui/bigmeet.js`: your man meets the hooded go-between, pipe and white eye, in a dark corner of a bar, then the
  boss in a hangar; the country from the ship's port), then the terms (`takeDialog`) or the favour window
  (`favourDialog`). The ship then waits for orders (pause kind, like prospecting). The AI's shadow leaning activates
  contacts where it is not yet ★4 in that country (`aiContacts`, `aiFavour`).
- **Favours** (★2, `FAVOURS`, `company.favours`; no infamy, no virtue, no order move, low pay, low risk):
  - 💰 *Le prêt*: lend `loanAmount` = 3 % of net worth (0.5–5 M$); it stays an asset (`lentOut` in `assetWorth`); after 60
    days it comes back with 5 %, but 1 in 2 is paid 90 days late and 1 in 10 never (booked as a loss, and it counts as two
    favours). Counts as a favour as soon as it is made (`company.mafiaLoans`, `mafiaDaily`).
  - ✉ *L'enveloppe*: 100–200 k$ for a run to a corrupt port (corruption > 0.15) within one leg among the 6 nearest
    (`envelopeTo`), carried with any cargo, never searched (`ship.envelope`); handed over before the date → paid and
    counted (`envelopeOnArrival`). Late → bring it back to the gang port within `MAFIA.envelope.back` 30 days, else a star
    is lost. Shown in the ship's risk lines and the important notifications.
  - 🕳 *La planque*: 5–10 days at the gang quay, holds empty, `MAFIA.hideout.perDay` 20 k$ a day (`busyWhat 'planque'`,
    `ship.hideout`); police raid odds from the ship's 5-step discretion scale, 25 % (voyant) to 7 % (insoupçonnable),
    0 at ★4 (`hideoutOdds`, frozen at acceptance). A raid: no fine, no count, the ship sails empty to the nearest open port
    (`endHideout`). Stopping early pays nothing and does not count.
- **The partnership** (`PARTNER` in `sim/mafia.js`, owner's picks 2026-12-21; real-play report: a player filling
  coasters in Shanghai and selling them in Vladivostok every ten days made about 64 M$ a year per ship, up to ~128 M$ with
  three, as the embargo's ×1.08 import price beats the natural gap of manufactures and machines, the thin market recovers
  in 12 days like any other, and neither China nor Russia fines the stamp). In a gang city of a country under embargo
  today (`partnerCity`: `darkPort` and `isEmbargoed`, never while that gang holds a grudge against the company), the gang
  counts the company's trade sales with a profit (`company.partner[port].deals`, buy-backs and warehouse sales left out):
  `free` 3 in `window` 90 days pass; at the `warn` 2nd a note `partner` step `warn` (toast: « Deux belles affaires à
  Vladivostok… elle aime les gens qui réussissent. Et elle compte. », with the rule). The next profitable sale is the
  racket (`partnerTake` kind `racket`): the gang takes its whole profit, and the company owes `loads` 3 loads sold there
  within `days` 120 (`owed`, `until`), each one leaving it `keep` 2 % of its profit (« votre généreuse part », kind
  `load`; `homeKeep` 10 % for a company whose home port is that city, `partnerKeep`; every company is hit, whatever its
  star there; the gang takes its share on every sale there meanwhile, but only a load worth at least `loadMin` half the
  average value of the sales it saw counts, `min`). A racket within `again` 365 days of the last one asks `more` one load
  more each time (`last`, `n`). Three ways out (rule 2), in `partnerDialog` (`ui/mafia.js`, Mafia theme), opened by the
  note `partner` step `start` (after the film `partner`, `paintBigRacket` in `ui/biggang.js`: the fedora man takes your
  captain into the quay bar, rakes the whole profit to his side and slides one note back, then grins; owner's picks
  2026-12-22) and from the important notifications: run the loads (the last one raises the company one
  star with that gang, `partnerStar`, never above `starCap` ✮2; ✮1 gets its own line in `STAR_PERKS`), pay `owed` × the
  average profit of the sales it saw (`payOffPartner`, booked `discret`, no star), or refuse (`refusePartner`: the gang's
  grudge `grudgeDays` 365, the usual `DARK.grudgeSeize` 30 % seizure risk at each call there, `grudgeAt`). Loads not sold
  by the date: the same grudge (`partnerDaily` in `mafiaDaily`, note step `late`). Notes `load`, `small`, `done` are
  toasts. Rule 1: the count shows on the port page's gang card and the ship's sale card (`partnerLine`; outside the gang
card the gang's lines sit in a Mafia-colour frame, `.mafia-line`, owner's ask 2026-12-22), the share before
  every sale and in every estimate ([06](06-trade-tenders-finance.md)), the important notifications list the loads owed
  and a next sale that will be the gang's. Every company: the AI's estimates take the share off, and when racketed it pays
  if it has `ai.payCash` twice the sum in cash, else refuses. Calm-market arithmetic (2026-12-21, not a game run): a
  company that keeps farming Shanghai→Vladivostok drops from ~128 to ~15–19 M$ a year, the other fine-free lanes into
  an embargoed port to ~5–16. Not measured in games.
- **Saves before 0.037**: `mafiaFromTrust` (`sim/migrations.js`): a gang that trusted you (old trust ≥ 2) → ★2, trust 1 →
  ★1 with one parcel; the most trusting gang of a country where a dark job was delivered → ★3.
- **The board** (`refreshBoard`, `boardOf(state, company, port)`): from ★3 (`MAFIA.board`) you see its board, only the
  jobs at or below your star (`jobLv`: kind `lv`, sanctioned crude and LNG ★4, other sanctioned goods ★3), which posts at most one job per slot: `noir` (a black job, kinds below) and, in a port exporting crude,
  fuels, gas, coal or ore, `sanction` (a sanctioned cargo). **One board per gang, shared** by every company at ★3 or more
  (owner's pick 2026-12-09, « a real Mafia would exploit this »: `state.gangBoards[port] = { jobs, at }`): the first
  company to take a job gets it, and while another company is also ★3+ with the gang (`associate`) it pays each of them
  `DARK.rivalry` 20 % less (`gangRivals`, `boardPay`, sanctioned cargo included; the board card says so). A job stays
  `DARK.board` (30) days, then the next one replaces it; a job taken leaves its slot empty the same time
  (`at[slot]`, `boardNext`). At your own shadow home a private board (`company.darkBoard[port]`) adds one job every
  `DARK.homeCooldown` (7) days that nobody else sees. A job's pay is stored as `base` and priced for whoever reads it
  (`boardPay`: gang perk, rivalry). Nothing is rolled at arrival; frozen ports post nothing. Ice counts the ship (owner's
  ask 2026-12-17): an ice-class hull docked at Sabetta in its longer window (`ICE.iceClass` days each side) reads the board,
  activates its contacts and takes jobs whose port stays open for it until the deadline (`iceOpenTill(state, port, t, ship)`
  in `sim/ice.js`, the same test as contracts and the big job). Boards are refreshed daily
  (`darkDaily`) and when an AI ship calls.
- **Read only at the quay** (owner's pick 2026-12-09, « just hide the contracts before we come into port »): the port page
  and the shadow medal page (`boardLines` → `gangCard` in `ui/mafia.js`, Mafia theme) show the gang's star, its perks and the
  rivalry line, never the jobs, missions nor their dates (owner's pick 2026-12-10: missions only through the contacts). Since 2027-01-01 the shadow victory page counts what the next star asks per country, by kind (`nextStar`), not the jobs themselves.
  Viktor, as advisor, says once per city and per new star what that star opens, never a job (`viktorDark` in
  `sim/advisors.js`, owner's pick 2026-12-10; nothing for a city under a vendetta until it ends). When a ship with empty holds is in a gang port (arrival, end of unloading, or
  daily at a shadow home) and the board holds a job it fits that the company has not seen (`toldTo`), `maybeDarkOffer`
  sends note `darkoffer`: the gang's pitch film plays BEFORE the choice (owner's pick: it introduces the possibility of a
  dark job and its scale against a parcel): `nextDeal` in `ui/scenes.js` draws at random, never twice in a row, the
  `deal` film (the captain shows the size of a parcel, the boss shakes his head, eyes closed: much bigger) or `dealPlan` (the boss draws the
  real ship's stowage plan, crosses out a small parcel and hatches the whole hold in red), both in `ui/bigshade.js` (owner's pick
  2026-12-09, « variety, like the parcel payments »; the big job's offer draws the same way), then
  the gang's board in a window (`darkOfferDialog` in `ui/dark.js`: `boardCard` with every job, the unfit ones greyed
  with their reason). Prendre… opens the job's terms (`takeDialog`, no film). Any dark job taken (VIP and big job
  included) starts « The Ring and the Star » (`darkSong` in `ui/dark.js`, owner's pick 2026-12-24: « we could play it for any dark job »): once in full over the
  game's music, at most once a game year per gang (`SONG_EVERY`, kept while the game stays open, never saved). « Pas maintenant »: the jobs wait in the Contracts tab of a ship
  docked there (`boardCard`: « Le tableau de {gang} », Prendre…), holds empty: unload a contract, then take the job. A discreet parcel takes no hold space and rides along, in either
  order (owner's pick 2026-12-09: it used to block the job but not the reverse; the big job too). Customs search each
  one on its own at every call, and a parcel found, in port or at sea, holds the ship 10 to 25 days, which can make the
  job late: said before taking either (`parcelAboardLine`, `darkAboardLine` in `ui/risk.js`). A sanctioned cargo is paid by the ship that takes it
  (`sanctionPay`, the same figure as `jobFor`): the card shows that ship's price even when something else blocks it
  (holds full, too deep, too far), and on a ship without the hold it names the ship it needs (« Pour un pétrolier »,
  méthanier, gazier, vraquier: `NEEDS` in `ui/dark.js`; owner's pick 2026-12-09, it used to read « ≈ 2 × fret »).
  Empty slots show their next date (`nextLines`), only for the slots the simulation posts (`slotsAt`: no sanctioned
  cargo once the embargo is lifted) and only once that date is set.
- **A dark job is a cargo** (owner, 2026-12-22: « this should be counted as specific cargo, not something else »;
  `hasCargo(ship)` in `core.js` = `ship.cargo || ship.dark`): with one aboard the ship cannot be sold or laid up
  (`sellShip`, `layUp`; until v0.061 selling the ship made the job vanish), it sails and is drawn laden, « À bord : » names it,
  the trip is a loaded one, and a bank seizure takes empty ships first.
- **Fixed when taken** (rule 1, `jobFor`, the one source for the screen, the simulation and the AI): the ship must reach
  the destination in one leg at service speed on full bunkers (`oneLeg`, no call where customs would search on the way),
  a seasonal destination must be open today and at the deadline (`iceOk`), the deadline is set from that distance, pay
  and customs factor (`customsK`, order of the seas) are frozen on `ship.dark`.
- **Saying no is free**: the job stays until the next one. The old refusal seizure and grudge (`refusalRisk`,
  `refuseDark`) are gone.

Each kind needs a star (`lv`, owner's pick 2026-12-10: the best paid and riskiest at ★4, the rest at ★3; ranking from the
game's own pay and customs figures).

| Kind | ★ | Ships | Pay | Infamy | Destinations |
|---|---|---|---|---|---|
| armes (militia weapons) | 3 | divers / conteneurs | 3–6 M$ + 0.5 M per 5 000 nm | +15 | conflict ports (djibouti, luanda, lagos, karachi, …), lax customs |
| migrants (people smuggling) | 3 | divers / conteneurs | 2–4.5 M$ + … | +20 | marseille, algesiras, genes, piree, mersin, constanta, new_york |
| contrefacons (luxury counterfeits, ✨) | 3 | divers / conteneurs | 2–4 M$ + … | +10 | dubai, singapour, hong_kong, shanghai, mumbai, djeddah, santos, … |
| cigarettes (contraband, 📦) | 3 | divers / conteneurs | 1.5–3.5 M$ + … | +8 | djeddah, alexandrie, mersin, durban, lagos, manille, jakarta, … |
| dechets (toxic waste to dump, ☣) | 3 | tankers, chemical tankers, bulk (`ships: 'bulk'`) | 2–4 M$ + … | +15, virtue −10 at delivery | lagos, abidjan, tema, luanda, chittagong, karachi, … |
| drogue (industrial drugs) | 4 | divers / conteneurs | 5–10 M$ + … | +15 | rich ports (rotterdam, le_havre, new_york, …), strict customs |
| vip (« Passager de marque », 🎩) | 4 | any ship, holds empty | 10–16 M$ + … | +10 | djibouti, karachi, colon, lagos, mombasa, chittagong |
| sanction (`SANCTION`) | 4 crude, LNG (`SANCTION.lv`); 3 others | a hold for the port's export (tankers, gas carriers, bulk) | `SANCTION.payK` 2 × what an ordinary shipper would pay that ship for that voyage (`sanctionFreight`: the contract formula without its random part, embargo premium included) | +`SANCTION.infamy` 8 | an importer outside the enforcing and embargoed countries |

The three newest kinds have their own delivery and aftermath films (`ui/bigdark.js`, `ui/bignews.js`, described under **Films** below).

- **Accept** (`acceptDark`): whole hold taken (`ship.dark`, `kind` and `good` for sanctioned cargo), `crossed = true`,
  infamy added at once: into the **secret file** (`company.secretInfamy`, no effect on the caps) while the company has
  no public infamy, else public (caps drop). Detection at each call = `min(0.9, detectionChance × weight)`, the weight per kind (`DARK_KINDS.detect`,
  `SANCTION.detect`, owner's pick 2026-12-11: the ship's discretion stays the main factor, each kind weighs apart):
  migrants ×2.2 (people can be heard), weapons, drugs and sanctioned cargo ×1.7, toxic waste ×1.5, counterfeits and
  cigarettes ×1.3 (cartons blend into the cargo); the big job keeps `DARK.detect` 1.7, the VIP its own rule. Caught → the
  secret file goes public (`revealFile`), infamy +10, virtue −25, fine 50 % of pay, ship **confiscated by justice**
  (bail `max(1 M, 60 % value)`, `bailOf`, or abandon), and a star lost with the gang that gave the job (`loseStar`; at ★3, its missions toward ★4 instead). Delivered → cash,
  "Le couteau" counter, a mission for that gang (`onMission(…, 'dark')`, sanctioned cargo included), the kind's virtue (toxic waste −10), order of the seas −1.5 (`SANCTION.order`: half for sanctioned cargo), aftermath
  news and film for black jobs only.
  Late → no pay, one mission erased (`loseMission`) and a grudge at the origin (`lateGrudge`), except at your own shadow
  home or at ★3 and more with that gang (so in practice only after a star was lost on the way).
- **VIP passenger** (`vip`, `VIP` in `dark.js`, owner's picks 2026-12-09: « very highly paid, but if you are getting
  caught… the threat doesn't come from the authorities… it comes from the Mafia that lost someone important »; vendetta
  length « one year, or until it strikes »): a ★4 `noir` kind. Any ship with
  empty holds (`jobFor` skips `darkCapable`); no delivery film yet (`film: false`: the parcel handover plays), aftermath
  news of its own (`AFTERMATH.vip`, toast only: `ui/notes-shadow.js` skips the `darknews` film for it). Customs find him in
  `max(VIP.detectMin 20 %, detectionChance × VIP.detect 2)`, capped 90 % (`darkDetect(..., kind)`). **Caught**
  (`vipCaught`): the authorities take him and hold the ship `VIP.heldDays` 3 days (`busyWhat 'saisie'`); no fine, no
  confiscation, no scandal, the secret file stays secret; a star lost with the gang (it is a ★4 job, so ★4 → ★3); order of the seas moves as for any catch (`'caught'`).
  The gang's country opens a **vendetta** (`company.vendetta[flag] = { from, t, until, price }`, `VIP.vendettaDays` 365,
  price = `VIP.blood` 1 × the job's pay): the first ship of the company that arrived by sea at a quay of that country
  after the vendetta began (`lastTrip.d1 ≥ t`) and sits there with empty holds and no departure planned at the daily
  pass (`vendettaTarget`, `vendettaDaily` in `darkDaily`) explodes or vanishes (`VIP.blast` 50/50, `vendettaStrike`):
  total loss, no insurance, the vendetta ends. Loaded ships, ships passing, ships already there or bought there are safe.
  Meanwhile that country's gangs offer nothing (`jobFor`, `maybeDarkOffer`, `maybeBigOffer`). **Way out** (rule 2):
  `payBlood` ends it at once (Office alert, port page, the window after the arrest: `vendettaDialog`). Rule 1: the
  terms, the board card and the ship's risk lines say it all before taking (`vipCaughtText`); afterwards the country's
  ports carry a violet « Vendetta » mark on the map (`portmarks.js`, a lit dynamite stick, the same 🧨 sign as the notification; red is the embargo's,
  already on those ports, and two stacked reds read as one), an urgent important notification 🧨, a « 🧨 vendetta » tag in the Set sail list, a
  risk line, a confirmation before sailing there (`vendettaAsk`), and standing orders call (`routeFlags` 'vendetta') or
  skip those ports (captain). AI: avoids those ports and pays the blood price once its cash holds `VIP.aiPay` 2 × it;
  it rarely takes the job (`DARK.aiMaxDetect` 22 % against a 20 % floor).
- **Closed destinations once blacklisted** (owner's pick 2026-12-10, « Drugs at sea, migrants via a port »: 11 of the 12
  drug destinations and 6 of the 7 migrant ones are in enforcing countries, closed to a blacklisted company, so half the
  board pointed at ports it could not enter). The shared board keeps one destination; `jobRoute(ctx, company, j, ship)`
  gives each company its own route, used by `jobFor`, `acceptDark`, the board card and the terms:
  - **migrants via a port** (`BACK_DOORS.migrants`: mersin, alexandrie, es_sider, jorf_lasfar, arzew): the gang lands
    them at the one nearest the closed destination, paid for that distance (same 0.5 M$ per 5 000 nm as `makeBoardJob`);
    card and terms say « Porte de derrière : … » (`backDoorText`).
  - **drugs dropped at sea** (`DROP`: kinds `drogue`, `risk` 1.5): the ship sails to the closed port, never enters it,
    and the goods go to a fast boat offshore. The coast guard finds the cargo at `min(90 %, 1.5 × that port's customs odds
    for the ship)` (`dropOdds`, `darkOddsAt` for the roll and every screen, `jobOdds` before taking). It then sails on
    alone to the nearest open port (`landFor`: not closed, not embargoed, not seasonal, deep enough), named on the card
    and the terms (`dropText`). `oneLeg(…, then)` and `planVoyage` count the fuel of both legs (no bunkering off a
    closed port); `planVoyage` lets the ship head for that one closed port (`ship.dark.drop`, `ship.dark.land`), no port
    fee there. At arrival `darkDrop` (called from `arrive` in `sim/game.js` before any docking) pays (the drug delivery
    film, `darkPaid`), lets a late job lapse (`darkLate`) or, caught, hands over to `darkCaught`: the ship is impounded
    at that port as for any find, and `seized.land` makes it sail on to the open port once the bail is paid
    (`resolveSeized`). A short « stay off the port » film before the terms (`dropOff`, `paintBigDropOff` in `ui/bigshade.js`: on
    the car hood the boss circles the port on a sea chart and crosses it out, a coast guard boat patrols inside, his
    finger pushes your ship to the edge, a white go-fast takes the cargo, the ship sails on to an open port). The AI goes through the same `jobFor`, and its 22 % customs ceiling makes it rarely take
    a drop.
- **Blacklist counted in jobs**: the board card and the shadow medal say « Encore N affaires noires au plus avant la
  liste noire » (`jobsToList`, with the lightest black job); the secret file stays as it is.
- **Grudge**: each call at that port → 30 % seizure. Shown on the map (thin black line under the port's name, a fedora and "Gang hostile" on
  hover) and on the port card with its end date; AI avoids those ports.
- **Seizure choice** (rule 2, `resolveSeized`): pay ransom (ship `max(500 k, 35 % value)`, crew
  `150 k + 120 k × crew level`, justice bail as above; all in `RANSOM` in `sim/dark.js`, with `bailOf` and `darkFine` (half the
  pay) that the offer cards call; freed in 2–5 / 10–20 days) or abandon (ship
  lost; abandoning a crew hires a new level-0 crew for 60 k$, XP lost; both cost virtue −8 for gangs).
- Before any dark job that would cross the blacklist line (including the +10 if caught), the player
  is warned (`crossesLine`).

## Aftermath news

`scheduleAftermath`: 5–18 days after delivery a generic news item ("combats", "overdoses", "drame de
migrants", fake notes, counterfeit medicines…) in that city; humans get it as a toast too. After a dark job the
toast never says it was their cargo (owner's call 2026-12-07: "the player knows"), and after an ordinary parcel there is
no link to the delivery either (owner's call: the player makes the connection).
**Films** (owner's ask 2026-12-07: "it's not just a package"; drawn to avoid the customs and pirate sets): a delivered
dark job plays `darkpaid` with `variant = darkKind` (on the `paid` note) instead of the parcel swap `paid`, then the
envelope as before; titles `DARK_TITLES` in `ui/notes-shadow.js`. Deliveries (`ui/bigdark.js`), redrawn in big
picture for v0.101: weapons, drugs and passengers stay sober (a derrick and long crates; bales at sea by night; a line of people before
dawn, no joke); the three ★3 kinds may be lighter: counterfeits (three buyers show off, the third a pair of expensive sneakers; no real
brand), cigarettes (the captain lights a docker's cigarette, then the crew under the no-smoking sign, then the whole port, the
lighthouse too), toxic waste. A dark job's aftermath news plays `darknews` (`variant = { key, office }`, owner's pick 2026-12-08,
`ui/bignews.js`): the evening news on a TV in the player's own pixel office (`officeOf` in `ui/notekit.js`: the level reached, the lavish room
if blacklisted); the camera goes into the screen, shows one report per kind, and back out, where the captain has seen it. Never a body. Without an office (credits) it plays in an anonymous dark room. ☰ → Scènes
"Suites de vos affaires noires : scène / notification" (`KEYS.darkNews`, `darkNewsOn`); ordinary parcels keep the toast. Never names real groups (store policy: people smuggling, not trafficking). None at an isolated
terminal with no town (`NO_TOWN`: Sabetta, Prudhoe Bay, Nome, Churchill, Ras Laffan, Ras Tanura).

Each shady port has its own invented gang (`GANGS` in `data/sanctions.js`, read with `gangName(port)`), the same
for the whole game: it makes the dark-job offer, holds the grudge shown in the departure risks, seizes ships and
crews, sells dubious lots ([06](06-trade-tenders-finance.md)), and is named in the seizure window and the news.
A navy operation can drive a gang out of a shady port outside the four embargoed countries for 180 days
([10](10-world-events.md) « Pirates against the navy »): no parcels, stolen goods or rewritten papers there meanwhile (`gangHere`, `state.gangsOut`).

Marseille joined the shady ports with the owner's gang name « Hauts l'un pique » (kept as is in English): parcels,
a `louche` cargo-loan profile and dubious lots there; no dark jobs (not embargoed). Before the war room (2026-12-20), "La Mafia" also named the ships front of
a campaign against a rival, a different thing.

## Infamy and the blacklist (`shadow.js`)

- Infamy only grows (dark jobs, caught cargo, takeover inheritance). Both reputation caps =
  `min(100 − min(80, infamy), 95 + deeds)`, public infamy only (virtue with « Mers propres »: `110 − min(80, infamy)`,
  [13](13-reputation.md)).
- Mafia ties for the war room's hits under the table come from the stars, not infamy: +5 % per star above ★1, all gangs together, up to +80 %
  (`mafiaTies` in `sim/mafia.js`, [14](14-rivalry-takeovers.md)).
- **Secret file** (owner's call 2026-11-29: infamy strikes when you are found out). While nobody knows (public
  infamy 0), dark jobs fill `company.secretInfamy` (`addInfamy`). It goes public all at once (`revealFile`, news)
  at the first dark cargo customs find, or by itself when public + secret reaches the blacklist line (a shadow fleet
  cannot hide). From then on every job counts at once. The line, the warning at 60, `crossesLine` (offer window, AI
  refusals, takeover checks) and "Le Juste" read public + secret (`infamyTotal` in `core.js`), so the blacklist and
  the shadow victory come at the same total as before. Only its owner sees the file (offer window, ship risk lines,
  Office → Compagnie, Guide, shadow victory page, important notifications at 60). A takeover does not pass the
  target's file to the buyer (nobody could see it before buying).
- Warning at `BLACKLIST.warn` 60. At 80 (secret file included, which then goes public) → **blacklisted forever**: ships cannot enter enforcing
  ports (planning and contracts refuse; the holder of « Briseur d'embargo » may send one ship every `PERKS.passDays` 30
  days into such a port, a voyage only, owner's pick 2026-12-20), bank = shadow bank (`SHADOW_BANK.credit` 40 % of the
  fleet, 60 % for « Ennemi public numéro un », plus 10 % with the deed « Sans tache », whatever the pact; the notice on entering the list, the important notification and the warning before a dark job read that share from `shadowLoan` in `sim/shadow.js`; the shadow rate: 10 % at ✮1 down to 7 % at ✮4, no trust term, [12](12-finance-bank.md)), but in
  shady ports shippers ignore reputation (the shadow network). Out of the takeover game, both ways: nobody can buy
  it, it buys nobody, and clean companies no longer count it for "Sole master on board" ([14](14-rivalry-takeovers.md)).
  The player sees it in the departure-board scene (`blacklist`, `ui/scenes-office.js`): the office flips tile by tile
  into its blacklisted version, the notice and **Compris** under it (the plain notice window with scenes off).
- Shadow-fleet victory: see [15](15-victories-honours.md).
- Misdeed "Ennemi public numéro un": the highest infamy among blacklisted companies (numbered: doing more takes it;
  owner's pick 2026-12-20, the first company blacklisted for good before). Its holder's shadow credit is 60 % of the
  fleet instead of 40 % (`SHADOW_BANK`, [12](12-finance-bank.md)).

## The shadow leader's big job (`bigjob.js`, owner's picks 2026-12-08)

Step 3 of the owner's « order of the seas » design: a blacklisted company can shake the whole world once a year. Approved
numbers (owner's answer "10 to 16M" to the proposal; knobs `BIG`, `BIG_KINDS`):

- **Offer**: once blacklisted (`bigReady`: on the list, not bankrupt, a year since the last one taken, none open), the
  gang of a dark port where the company is ★4 ("de la famille") offers it to a free, empty
  ship at the quay, on arrival or after unloading, instead of that call's ordinary dark offer (`maybeBigOffer`, hooked
  through `darkOnArrival`'s `big` hooks and `portHour`; dark.js never imports bigjob.js). Certain, no roll, at most once
  a week (`BIG.reoffer`, `company.bigAskAt`). « Pas maintenant » costs nothing. After one is taken, the next comes
  `BIG.every` (365) days later (`company.bigNext`).
- **Pick one of three** (`ui/bigjob.js` `bigOfferDialog`, the 'deal' or 'dealPlan' scene first, `nextDeal`). Pay `BIG.pay` 10–16 M$ (with
  « Menace mondiale »'s bonus, `gangPay`), whole hold, counts as a dark job of that country (`onDarkDone`:
  misdeeds, shadow fleet). Infamy `BIG.infamy` (+15) at once.

| Job | Ship | Destination | Event on the date |
|---|---|---|---|
| `milice` arms for a militia | cargo or container ship (`darkCapable`) | nearest of Djibouti, Djeddah | Suez closed 21 days |
| `brut` stolen crude | crude tanker, transponder not sealed | nearest of Karachi, Mumbai, Port Klang, Ho Chi Minh | oil freight × 0.75 for 30 days |
| `greve` paid strike | cargo or container ship | the target's home port, or the nearest port of its region still open to a blacklisted company | no loading or unloading in the target's home port for 7 days |

- **Reach**: a destination is listed only if the ship reaches it in one leg at service speed on a full tank (the departure's own
  autonomy rule: no stop where customs would search) and, for a seasonal port, if it is open now and on the date.
- **Date**: fixed at acceptance, at least `BIG.lead` (30) days ahead, more for a long trip (`slack` × sea days +
  `spare`). Deliver before it; the event fires on that day (`bigDaily` → `fire`).
- **Rumour (rule 1 for everyone)**: at once in the news, region and date (and the target port for a strike), a toast
  for human rivals (`threat` note with `bigJob`, « Guetter · prix »; pauses with auto-pause), a line in their important notifications (urgent for the
  target), a chip in « En ce moment ». If the job ends early (caught, dumped, late, ship lost) the news says the threat is off.
- **Customs watch**: any rival can pay `BIG.watch` (25 %) of the pay, once per job (`watchBig`). In the region's ports
  (`job.ports`; for arms, Djibouti and Djeddah) the carrier's customs odds double, never under 30 %, never over 90 %
  (`watchedOdds`, `bigDetect`: the screen and the roll agree). The carrier is told at once with its odds before and
  after (not who paid) and may dump the cargo (`dumpBig`: no pay, no event, no grudge; the infamy and the year's wait
  stay). The payer is told if customs find it.
- **Caught**: as a dark job (`darkCaught`, shared with dark.js: ship confiscated against bail, fine half the pay, secret
  file out, infamy +10, virtue −25), and no event. **Late**: no pay, no event, a grudge at the origin except at the
  shadow home.
- **Order of the seas**: −10 in all ([10](10-world-events.md)); caught: +3 and as much off the carrier's pull, like any
  dark job caught (`darkCaught`).
- **Films**: the arms delivery plays the dark job's `darkpaid` / `armes` film and its aftermath news; the crude and the
  strike have no delivery film yet (`noFilm` on the `paid` note: straight to the envelope).
- **AI**: a blacklisted rival takes it when it can pay a full tank (`aiBigChoice`): the strike aimed at the rival
  closest to a victory (`bestFrac`), else arms, else crude, only where customs odds stay under `DARK.aiMaxDetect`. AI
  rivals pay the watch (`aiWatch`, once per job) when they are the target or when the carrier leads a victory race (a
  virtuous rival also when the carrier is half way to a victory),
  with cash ≥ `BIG.aiCash` × the price, misses included (`aiMisses`); an AI carrier dumps when the watched odds reach
  `BIG.aiDump` (50 %).
- Saved: `state.bigJobs[]` (`{id, by, kind, shipId, from, to, target, port, region, ports, pay, t, date, status: open |
  delivered | done | failed, watch, end}`, kept `BIG.keep` days after the end), `state.oilGlut`, `company.bigNext`,
  `company.bigAskAt`, `ship.dark.big` (same `ship.dark` as a dark job, so every « dark cargo on board » check applies).

## Supplying the pirates (`sim/supplies.js`, `SUPPLY`; owner's pick 2026-12-28)

The Shadow's job, open to every company at ✮4 with a gang. What it does to the sea and its opposite, the navy's operation, are in
[10](10-world-events.md) « Pirates against the navy ». NOT balance-tested.

- **Taking it**: button « Ravitailler les pirates » of a docked, empty general cargo or container ship (no sealed transponder), in the city of
  a gang at ✮4 without a vendetta there. The window (`supplyDialog`, `ui/supplies.js`) shows the nine seas (how dangerous today, asleep,
  out of the ship's range), the port that ends the trip (the 8 nearest she can reach, `near`), the pay, the odds, what being caught
  costs. She sails at once, through the pirates' flag on the map (a way point, `sim/waypoints.js`, `ship.via`).
- **Pay**: 2 % of the company's worth (`share`), 4 to 16 M$ (`pay`), in cash at the meeting; then 20 % of every ransom paid for an attack in
  that sea during the wave (`PIRACY.supply.ransom`, `ransomShare`; book `discret`).
- **The navy at the meeting** (`supplyOdds`): 25 % for a gaudy ship to 7 % for one above suspicion (the scale of the hideout,
  `MAFIA.hideout.raid`), fixed at loading and shown before. Found, she gets no pay and no wave, is escorted to her port and judged there like any
  dark cargo (`darkCaught`: fine, bail, virtue, infamy; the Mafia hushes up a first catch).
- **Everybody hears** the day she loads. One rival can pay the navy a quarter of the pay (`BIG.watch`): the odds double, 30 % at least
  (`BIG.watchMin`). The carrier is told at once, with the new odds, and can throw everything overboard (`dumpSupply`: no pay, no wave).
- **What it costs**: infamy +15 (`SUPPLY_LOAD.infamy`), the clean deeds (`onDirty`); at the meeting it counts as a dark job of the country
  that loaded her, and the compass loses 8 points in all, counted in the company's pull.
- Customs informants do not work on her (« La marine s'occupe des pirates, pas la douane. »).

## The family's moves (`sim/family.js`, owner's pick 2026-12-19)

Owner: « We need to give shadow some tools to overwhelm the other 3 players if it leads… maybe there's a need to disrupt
the other player's abilities to perform their rightfull actions that keep the balance of the order gauge »; « these
options can be expensive, shadow doesnt care about burning cash »; unlocked by the shadow victory's own requirement. A
company on the blacklist and ✮4 in a gang of each of the four countries (`shadowReady`, [15](15-victories-honours.md))
can buy three moves (`FAMILY_MOVES`), each against one of the forces that raise the order of the seas
([10](10-world-events.md); in the test games the reports of dishonest shippers lifted it most, then the council and
customs catches):

| Move | Price | Effect, for `FAMILY.lasts` (182) days | Read in |
|---|---|---|---|
| Loi du silence 🗯 | 30 M$ | nobody hears of the good companies do: deeds, emergency aid, reported shippers and the monthly lift of respected companies no longer raise the order, whoever does them (`ORDER.hush`; reports only before 2026-12-31). They still count for all the rest (virtue, victories). The navy, the council, a customs catch, a contact brought down, the world's news and the drift still raise it. Said on the compass (hover, month's window), in the report dialog, on the reputation page, in the two countdown warnings; Grace stops asking for aid and reports | `moveOrder` in `sim/order.js`, `ui/seaorder.js`, `ui/payment.js` |
| Conseil acheté 🎩 | 40 M$ | the maritime council rejects every measure: an announced measure that has not begun falls; a session (yearly turn or emergency) is held and voted down (it counts as the turn, or as the fall's session); a running measure goes on | `councilSession` / `councilDaily` / `pickMeasure` in `sim/council.js` |
| Douane achetée 💰 (« Douane à la solde » before 2026-12-31) | 20 M$ | tipping off customs about a parcel (`tipOffCheck`) or a dark cargo (`tipDarkCheck`) on its ships is refused, with the reason on the greyed button; tips already given are dropped, on parcels too (since 2026-12-31). A rival can still pay customs to watch the yearly big job (`watchBig`) | `customsBought` in `sim/plots.js`, `buyFamily` |

- Each move can be bought once every `FAMILY.every` (365) days, with cash (`familyCheck`, `buyFamily`), from « Appeler
  la famille » in the second row of the war room since 2026-12-26 (`familyOrder` in `ui/owntools.js`, [14](14-rivalry-takeovers.md):
  one line per move (`line`: what it does, kept to about 50 characters so that it holds beside the price), the whole sentence (`text`)
  once picked, what is missing; for the council, when it meets next, since a move bought when no session can come would do
  nothing: `councilAhead`). The shadow victory page keeps one line on them and those running (`familyNote`), and a button there in its header (`toolKey`).
- Rule 1: announced to everyone the day it is bought (news, a `threat` toast to every other player), a line in the
  important notifications while it runs (yours and theirs, `ui/alerts.js`), and the end in the news.
- Counter-play: each country where the company loses ✮4 takes `FAMILY.starLoss` (60) days off every move it has running, and
  does not stop them (owner's rule 2026-12-31; before, they all stopped the same day). A dark cargo caught by customs costs the
  star of the gang that gave it, « Faire tomber un contact » one or two countries' stars. `loseStar` (`sim/mafia.js`) counts the
  countries in `family.lost`, `familyDaily` cuts the days that same day, with a line in the news and a notice to the player; a move
  with fewer days left than that ends. In Russia, ✮4 in another city keeps the country. Buying one still needs all four countries.
- One reader for the rules, `familyOn(state, id, cid)` / `familyEnd` in `sim/order.js`. Saved: `company.family = {
  until: {}, next: {}, lost: 0 }` (new company in `sim/game.js`, default in `sim/migrations.js`).
- AI: the shadow brain buys each move as soon as it opens and cash covers twice the price, the council only when
  `councilAhead` ([16](16-ai.md)); brains countering a shadow leader stop reporting shippers under the silence.

## Viktor's paid call (`sim/viktorcall.js`, `ui/viktorcall.js`, `VIKTOR_CALL`; owner's picks 2026-12-31)

On the Set sail card, under the risks, whoever the player's advisor is: Viktor Grom knows if this trip will be stopped, and by whom. He
says nothing before he is paid. Not a finer percentage: a yes or a no, for this trip.

- **When he shows** (`viktorQuote`): the trip has between `from` 10 % and `to` 95 % of chances to be stopped, all dangers together
  (`dangersOf`): pirates coming aboard, a patrol finding the parcel, the embargo stamp or rewritten papers read, customs finding the parcel or
  the dark cargo, a gang's grudge, a detention, an old hull or a fake certificate fined. Each chance is the one the simulation rolls. Never on
  contract cards, nor for a delivery to the pirates (it is played at the meeting point), nor on a ship under standing orders. A punishment that « un ami de Viktor » (Trident prize) would erase is not counted.
- **His price**, all of it written in the window before paying (rule 1):
  - one crew point of that ship (`spareSailor`, `dropStep` in `sim/crew.js`): a point not placed yet, else one level of the least advanced
    skill. **Never the point that keeps the captain at the helm**: with only the old hands left at level 3, the key is off. A crew that drops
    under six points loses the regular line until the point is earned back; the window says so;
  - `fee` 10 % of what the worst of these dangers would cost, at least `min` $10k (`discret` book);
  - the moral compass −1 (`ORDER.moves.viktor`, [10](10-world-events.md)): the sailor goes to the shadow crews. The window tells the story: he has made room in his own crew.
- **His answer** takes the place of the row: « On vous attend » (the danger, where, what to do) or « Voie libre ». When the parcel is what
  gets caught, « Jeter le colis… » is right there (`jettisonDialog`).
- **How he knows** (`sim/fate.js`): at the call the trip's luck is drawn and kept on the ship (`ship.viktor[port]`); the real checks read it
  (`drawn` on arrival, `hourDrawn` for each hour at sea, `nextDraws` for the chase and the boarding) instead of rolling. So he tells what will
  happen, and the odds stay those of a ship that never called him. Without a call nothing changes, draw for draw.
- **Right 95 % of the time** (`right`; « Let's say he's right 95% of the time », « Not 80 »): at least 95 % of his « stopped » and at least 95 % of
  his « clear » are true, whatever the risk. The rarer outcome is told wrong 5 % of the time, the commoner one less often in proportion.
  Checked on copies of a save: with a parcel (440 trips) 145 of 150 and 281 of 290; with pirates, in a sea made lawless for the test (1 100 trips),
  108 of 114 and 973 of 986.
- The answer holds for this ship and this port for `keep` 30 days, or until she leaves that port again. Throwing the parcel away, repairing or
  hiring guards changes the trip: the answer goes. Calling again within the 30 days reads the same luck: he cannot be asked until he says yes.
- Computer players never call him: they weigh the risk themselves. Not balance-tested.

## Shady-deal hub

Hired pirates, bought officials and sabotage are no longer sold port by port: they are the flavours of « Frapper ses affaires »
under the table, launched from the war room on the rival card, with no docked ship needed — see [14](14-rivalry-takeovers.md).

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Blacklist (infamy 80): enforcing ports closed, shadow bank only (40 % of the fleet, 60 % for the highest infamy on
  the list, « Ennemi public numéro un », owner's pick 2026-12-20: « make it 40% and this perk will raise it to 60% »; 10 % at ✮1 to 7 % at ✮4 since 2026-12-19, +15 points before), but shady ports'
  shippers ignore reputation (the shadow network) — without it a blacklisted company starves. Warned at 60, and before
  any dark job that would cross the line (including the +10 if customs find the cargo).
- Customs bribe (2026-12-23): « The bribe is a very one shot option, that doesnt take into account the environement, does
  it? » → picked « Yes, with an officer who remembers »: place, moment, size of the envelope, and a year of memory either way.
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
  ★4: VIP, drugs, sanctioned crude and LNG, big job). Perks: ★2 cheaper papers everywhere (friendship), in that city ★3 a late job forgiven, ★4 no
  customs search. Caught: a parcel erases a mission, a dark job / sanctioned cargo / VIP / big job costs a star (at ★3 only the missions toward ★4, since 2026-12-24). The
  port page and the shadow page show stars and perks only; missions only through the contacts. Mafia theme on every gang
  card. Not measured.
  The VIP passenger
  (owner's picks 2026-12-09): any ship, paid like a big job; caught, the authorities are fine with it, the Mafia is not: for a
  year (or until it strikes) the first ship of yours sitting empty at a quay of that country explodes or vanishes, uninsured,
  unless you pay the blood price (the job's pay); shown on the map, in the important notifications and before sailing there. People smuggling, not human trafficking (store policies).
  Aftermath news never names real groups. Winks at real brands only on reliable shippers.
- Rewritten papers (owner's picks 2026-12-18): the fine-based price was « no service would bill you like this » and
  unexplained (he searched the game for « less expensive mafias »). Now: priced on the ship (model, age) and each gang's
  rate « way more volatile. It goes down to 0,7 but can go way higher than the median price on small periods »;
  friends of the Mafia pay less (« if you invest in their services, or if you have more stars »); no explanation of the
  price (« believe me my friend, it's the best price you can get »). Traced: « hold the boat for 1 month, and clean the
  boat of stamps », said as a small « * » line before paying. A gang never quotes another gang's price (« what kind of Mafia
  would do that? »). Papers and stamps move the order gauge « flat » for
  companies not blacklisted (« we want this to move »).
- A dead ship's number (owner's asks 2026-12-31): « I would also need a "super falsification" where you could literally pay to remove embargo from
  the ship, but only on certain specific conditions, and only once a year. (it has to cost) », then « restrain access to this, or some actions
  are required to unlock it ». Two stars with a gang alone were too loose. On the price: « if we need to give away a ship, maybe it doesnt need to
  be so expensive », hence the papers' price. The wreck answers « So some people could still pull it off without sacrificing a ship? »
  (« Great idea. We need a diving video. »). The effect: « the wielding tool should be used as an effect to remove the embargo stamp », « it's not
  some small thing to do, we can spend 8 sec ». Turned down: a price based on the fine. Set aside: copying a living rival's number (the same kind in
  the same gang port in 1 of 38 old saves). Not measured.
- The partnership (owner's picks 2026-12-21, after a real-play report of a coaster farm Shanghai→Vladivostok): a
  « mathematical answer » (an import premium that fades with volume) was turned down: « I want the city and its shadow
  owners to react to this influx of imports by doing something, enforcing something, but not in a subtle way », then « the
  gang stealing your profit and forcing you to run it a few more times than just cutting it ». His rule: « Let the players
  do it 3 times before the gang comes on the 4th time. the message comes at the 2nd time. the gang lets the player keep a
  razor thin margin, calling it "your generous cut" on the next loads. Of course, it's called a partnership. if you do it,
  you get 1 star. paying the runs does not give you the star. » and « Cut the profit to 2%. the cut is ridiculous on
  purpose, it's adding salt to the injury. I was thinking of this as just a way to become only 1star or 2star tops. 3
  stars is actually requiring a different scale of work. » Defaults told to him with it: 90-day window, 3 loads in 120
  days, one load more when it comes back within a year, refuse = the gang's grudge for a year, only sales count. Then
  (2026-12-22): « Everyone can be hit. It just makes a better cut with the person from the home port. (10%) » and « Put
  the line of "associé" in a frame that matches the mafia colors. » Not measured.
- The family's moves (owner's picks 2026-12-19, `sim/family.js`): once on the blacklist and ✮4 in all four countries (the
  shadow victory's requirement), three expensive moves against what lifts the order of the seas, six months each, once
  a year, announced to all: Loi du silence 30 M$ (reports lift nothing), Conseil acheté 40 M$ (measures voted down),
  Douane à la solde 20 M$ (tips wasted); losing a ✮4 stops them. Not measured.
- The same sheet (owner 2026-12-31): « please review the french version of coup de la famille. in the war room. it looks awfull »: new
  French, picked with its picture: the button is « Appeler la famille » beside « Appeler la marine », customs « Douane achetée ». Then, on
  the star rule: « the rule for losing a star should be removed for your actions », « It should shorten the shield however », « like 2
  months less ». Not measured.
- Bought customs cover parcels too (owner 2026-12-31): « douane a la solde should do both, cargo and parcels ». Until then a parcel's
  tip went through. A « Loi du silence » that would hide the ships from informants was dropped the same day, since customs already
  ignore the tips: « what's the point of silencing informants if you already make the customs ignore it? » Not measured.
- « Loi du silence » smothers every good deed (owner's pick 2026-12-31, « No good news gets out », after « having a capacity reworked for loi du
  silence is needed indeed »): before, it stopped reports only, under 2 points a year per rival. In the 20 games on v0.109 respected companies
  and deeds gave the compass back about 1.8 of the 3 points a month that the shadow fights, so about 10 points in six months, as
  much as one council measure. The three moves share nothing: public opinion, the council, customs. An estimate, not measured in play.
- Discreet offers and the embargo fine (owner 2026-12-24, on the full-game playtest): « at the same level as the informant, just do a
  second line saying: discreet offers available here (there's no need for informant to take a full line) when there are discreet
  offers available. this would open a newly designed tab. (still the same style, but it would be cool to have custom buttons,
  and a rework on the parcels (like a bit of change on the way they are represented, size, color and package) »; the fine: « just
  add "minimum 1.88 fine" hoover to know more ».
- Customs leave the third star (owner's pick 2026-12-24, « Build all five » on the card of the balance check). In 12 expert
  games on the v0.103 rules, a search took a third star and everything done toward the fourth 56 times: the shadow player
  held ✮4 in the four countries for 4 % of its time on the blacklist, and never won. A catch at ✮3 now clears the missions toward ✮4 only; at ✮4
  it still costs the star, and every other price of a catch (ship, fine, infamy, virtue, order of the seas) is unchanged.
  The other half of the pick, the war room's « Faire tomber un contact », is in [14](14-rivalry-takeovers.md); since 2026-12-26 a star it takes
  comes back after any two missions for that gang. Tried in 12
  expert games with the four other changes of that day: the shadow fleet finished twice, after a respect win
  (`docs/balance/history.md`).
- Silver stars are the reputation of the shadows (owner's pick 2026-12-24, « after all, it's their own reputation system »): the sum
  of a company's gang stars, 3 points each, makes up for a low reputation when it sells honest goods ([06](06-trade-tenders-finance.md)
  « Selling », `sim/lowrespect.js`). They count in every port, gang or no gang: « I'm tempted to say A, but we need something to
  explain it ». The explanation: **the gangs' shell companies sign the honest sales in the company's place**, the buyer in Shanghai
  reads another name. Said when a star is gained (`told` in `sim/mafia.js`), on the gang's card (`frontsText`), on the Shadow Fleet
  page (`starsLine`, both in `ui/lowrespect.js`), beside the sale prices and once per game by Viktor ([15](15-victories-honours.md)).
- The Mafia hushes up your first catch (owner's pick 2026-12-24): « there should be an option where you could have like a shield for your
  first bad control for shadow players. only the first one, they need just this tiny shield », then « probably make the 1st star mafia
  protecting you provided you go further the dark side path ». On the card he picked « The first hidden cargo found », parcels and big
  cargoes alike; his other choice was the very first bad control of any kind, embargo fines included (used up early on a small
  embargo fine in 14 of 19 test games). The bill's content (fine, bail, virtue, not the infamy) and « one job for any gang » are my reading, told to him.
- The first catch of the year is light (owner, 2026-12-25: « Small shadow actions should be worth it for anyone »; pick « All five »): at
  3 × the pay, a bulk carrier or a tanker lost 130 to 280 k$ a parcel on average (searched one time in three), a cargo ship gained about 250;
  with a first catch at 1 × every model gains (107 to 463 k$, cargo ships still best; sums on the formulas, ship days lost not counted).
  A company that lives off parcels still pays the full price from its second catch. The computer rivals know it (`light` in `parcelOk`,
  `oddParcel` in `sim/brains/roads/parcel.js`).
- Supplying the pirates (owner, 2026-12-27: « Could the job be... helping pirates? »; rules approved 2026-12-28 02:13 UTC): the Shadow's way to pull the
  compass down in big steps, on its own initiative, because all else was ready by year 4 in 18 of the 20 games on v0.109 and the compass was the wall.
- Viktor's paid call (owner, 2026-12-31): a first version, free, was refused: « I'm not in favor of any new option providing more info than what
  is already provided for free. It doesn't have to be money though. There's multiple resources in the game. But he's not the free advisor of
  everyone. And advisors shouldn't speak on every screen without having a good reason to. I he could actually tell you if you gonna get caught
  80% of the time for a significant price (not only money), that would be great. » Then: « A crew point and money is a great idea, but its shouldn't
  remove the auto-captain. There should be a good explanation given, explaining that he will make some room for the sailor in his own crew. This
  should also lower the moral compass : you basically give away someone to the shadow staffing. » The 10 % he takes was on the card he picked;
  the 10 % threshold, the −1 on the compass and the 30 days are ours.
