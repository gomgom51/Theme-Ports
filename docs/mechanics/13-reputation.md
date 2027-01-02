# 13 · Reputation: trust 🤝, virtue 💚, infamy

File: `sim/core.js` (`standing`, `changeTrust`, `changeVirtue`, `changeReputation`, `earnTrust`,
`earnVirtue`, caps, `STANDING`, `VIRTUE_SOURCES`, `slowVirtue`, `oilVirtueLoss`, the `TRUST` knob and slip counting
in `changeTrust`), `sim/trust.js` (trust vs rivals: `trustTarget`, `onTimeTrust`, `rivalsGap`, `closeTrustQuarter`,
the bonus hook), `honours.cleanConduct`.
UI: ★ next to the cash (limiting score in red), monthly letter ([18](18-first-game.md)), trust gained on each payment window. Office → Reputation shows ★ with a
flavour line per reputation band (`repQuote` in `ui/reputation.js`), today's effects of each score (the trust card
starts with the target and "more / less reliable than the market") and, below, who trusts you (the five shippers closest to you, the others and your rivals' loyal ones folded), then folded: the explanation with your points, the quarterly report, trust and
virtue (`trustReportBox`, folded under « Rapport du trimestre · Tn AAAA » since the 2026-11-30 review; the monthly
letter's « Le rapport du trimestre » opens it, `setFold`) and your flag and home port. The explanation (`reputationGuide`) holds the cause-by-cause breakdown (this month / last month), the explanation
cards and today's target with its parts.

## The two scores

- **Trust** (`company.confidence`): can you be counted on. The **whole economy reads trust only**.
- **Virtue** (`company.virtue`): the greater good / press image. Reads: reputation victory, image
  shippers' pay, inspection odds in image ports.
- **Reputation** (`company.reputation`) = min(trust, virtue); only judges the reputation victory.
- Start: trust = `START_TRUST` (50) for every company, virtue = `FLAGS.rating × 0.5 + 25` (`startVirtue(flag)`). Owner's pick
  2026-12-22 (« Everyone starts at 50 »): new players never noticed trust, because a company from Rotterdam started at 68 and
  6 contracts out of 585 asked for more on day 1; at 50 it is 114. Known side effect: the starting credit line moves by
  25 000 $ per trust point and loans by 0.06 point per trust point (`creditLimit`, `interestRate`). A forced expulsion (embargo takeover, [03](03-home-ports.md)) blends 30 % toward the new flag base.
- Caps: `min(100 − min(80, infamy), REP_BASE_CAP 95 + min(5, deeds))`. Deeds raise the cap (and
  both scores) by 1 each, for the first five. The deed « Mers propres » sets the virtue cap to `PERKS.virtueCap` 110
  (− infamy, like the others; `virtueTop` in `sim/perks.js`); above 100 virtue brings nothing more (image pay, image-port
  inspections and the oil loss read it capped at 100), it only keeps virtue losses off the reputation while virtue stays
  above trust. An official « Semer le doute » (war room, [14](14-rivalry-takeovers.md)) hits trust, so it still reaches the reputation.
- **A doubt is answered by deliveries** (`sowDoubt`, `answerDoubt`, `doubtLeft` in `sim/core.js`; owner's pick 2026-12-25): the trust an
  official doubt takes is owed back (`company.rumor` = `{ left, each }`), a tenth of it at each on-time contract (`TRUST.answer` 10), on
  top of the ordinary step. A second doubt adds to what is left, and the whole comes back in ten deliveries again. Nothing is owed
  past the trust cap. For every company, the player included.
- `earnTrust` / `earnVirtue` gains shrink near the top: `× (1 − score/110)`.
- On-time deliveries no longer add a fixed amount: they pull trust toward a target set against the rivals
  (see "Trust vs rivals" below).
- Every change is logged by cause (`standingMonth`) for the monthly summary.

(Do not confuse with `company.mafia[port]` = the gangs' stars ★1–★4, see [11](11-grey-black-trade.md); the old `company.trust[port]`
is only read once, to convert a save.)

## Who reads trust

contract `minRep` (`checkContract`), shipper `clientRep`, dispute odds and arbitration (`payments.js`),
credit limit and interest rate (`core.js`), cargo-loan access and LTV (`trade.lenderTerms`),
prospecting odds, financial-hub discount, reprieve odds; through reputation (the lower of trust and virtue), the
shareholders' vote on a buyout offer (−0.3 point of the buyer's odds per point of the target's reputation up to 85, −2.3 per point above it (owner's pick 2026-12-19, « the highest respect points should actually be valued way more »: −25.5 at 85, −37 at 90, −60 at 100), `repShield` in `takeoverOdds`; the target's public infamy on the same scale since 2026-12-20, owner: « Like trust », up to 100 since 2026-12-24 (`TAKEOVER.odds.infamyMax`); against a blacklisted company, each point of the buyer's reputation above 50 cancels one point of that infamy (owner's pick 2026-12-25, `odds.cleanFrom`, `clearedInfamy`), [14](14-rivalry-takeovers.md)
in `sim/takeover.js`, [14](14-rivalry-takeovers.md)),
AI conqueror prey choice; under 40, the sale price of honest goods (`LOW_RESPECT`, [06](06-trade-tenders-finance.md) « Selling »).

## Trust sources

| Event | Δ trust | Where |
|---|---|---|
| On-time contract delivery | 0.025 × (target − trust): up toward the target, or down to it ("retour vers votre cible") | trust.onTimeTrust, from game.deliverContract |
| Late delivery | −(2 + 10 × penalty) (`lateTrust` in `sim/economy.js`, said on the contract card) | game.deliverContract |
| Damaged cargo delivered | −8 × damage | game.deliverContract |
| First call at a port | +0.5 × (1 − trust/110) | game.arrive |
| City tender served | +1.5 (dégressive), × 0.4 per earlier delivery of the company to that tender | trade.deliverTender (`tenderBonusShare`) |
| Bargain lot bought (the seller is helped) | +1 (dégressive) | trade.takeLot (`LOT.trust`) |
| Caught selling dubious goods with rewritten papers | −3 | actions.sellDubious (`DUBIOUS.trust`) |
| Arbitration won / lost | +1 / −1 | payments.dailyReceivables |
| Collision / grounding | −2 | incidents |
| Detention | −3 | game.arrive |
| Out of fuel at sea | −1 | game.sailHour |
| Abandoned contract (emergency button) | −15 (`ABANDON.trust`) | actions.abandonContract |
| Hijacked / ransom negotiated | −3 / −3 more | piracy |
| Sinking | −5, and −10 more with contract cargo | game.sink |
| Bank seizure | −6, −10 more with contract cargo | game.checkBank |
| Takeover | blend toward target (weighted by fleet value, 50 %) | takeover.executeTakeover |
| Deed (first five) | +1 (both) | honours.checkDeeds |
| « Semer le doute » official (war room) | −4 / −6 / −8 by step, × `pressK` (`'doute semé'`, not a slip); during the 100 hold the countdown waits for 100; given back by the next ten on-time contracts (`TRUST.answer`, `'doute démenti'`) | warroom.launchWar |
| Trust paid for a war room move (official) | −4 (`WAR.trust`, `'QG stratégique'`, not a slip) | warroom.launchWar |
| Viktor's prize at the Trident ([19](19-trident.md)): trust for you, or a doubt on a rival | +20 / −20, never under 30 (`TRIDENT.trust`, `trustFloor`) | trident/prizes.js |

## Trust vs rivals (owner's choice, 2026-11-28)

Before, each on-time delivery added +1.5 × (1 − trust/110). Gains grew with the fleet, losses stayed rare, and every
honest company reached the cap of 95 within about eighteen months. Now shippers judge you against the market.

- **Target** = `TRUST.base` 82 + `TRUST.rivals` 300 × (your reliability − market reliability) + bonuses, kept
  between `TRUST.floor` 20 and the trust cap + `TRUST.overshoot` 5. Each on-time delivery moves trust `TRUST.step`
  (2.5 %) of the way to it. A bigger fleet reaches its target sooner, not a higher one.
- **Overshoot** (owner's choice, 2026-11-28): trust itself stops at the cap, but a target above the cap lets it
  really reach it. Clamped at the cap, trust only crept toward it (2.5 % of the gap per delivery, ordinary slips
  kept it about 4 points under), so 100 was out of reach even with the full new-ship bonuses.
- **Reliability** = 1 − slips / deliveries (`company.rel = { d, s }`). Every trust loss from your service counts as
  a slip weighed by its size (`loss / TRUST.slip`, a late delivery ≈ 1, at most `TRUST.maxSlip` 3 for one mishap: a
  wreck is not six late deliveries). Not slips: the drift back to the target, a takeover, a change of flag. Both
  counts fade by `TRUST.memory` (× 0.9) every month: shippers remember about ten months. A late or damaged delivery
  forgiven by the moral credit of the deeds held ([15](15-victories-honours.md), `MORAL`) costs no trust and no slip.
- **Trusted carrier**: from reputation 60 every shipper pays more, 1 % then 2, 3 and 5 % at 70, 80 and 90 (`TRUSTED.steps`, doc 05). Under
  60 on the moral compass, every respected company also lifts it a little each month (`ORDER.lift`, [10](10-world-events.md)), except under a shadow company's « Loi du silence » ([11](11-grey-black-trade.md)).
- **Small record, cautious judgement**: the gap to the market is weighed by d / (d + `TRUST.prior` 20), as if you
  also had 20 average deliveries. Without it one late delivery cut a two-ship company's target by 15 points
  (rule 3: small fleets must stay viable). A new company starts at the market's level.
- **Market reliability**: all active companies, weighted by their deliveries.
- **Bonuses** (`trustTargetBonuses` in `sim/trust.js`, `[{ src, value }]`): recent fleet up to +10, "future"
  contracts up to +8 and « dernier cri », +1 per ship of this year's step up to +3 (`techTrustBonuses` from
  `sim/tech.js`, doc 07, `TECH_TRUST`; owner's pick 2026-12-11), and deeds: `TRUST.deed` 3 points
  for each of the first five deeds (`deedBonus` in `core.js`, line « hauts faits », up to +15; owner's pick 2026-12-07),
  and the Salon naval's Pavillon d'honneur: `SHOW.trust` 3 for the year of the show (`showTrustBonus` in
  `sim/boatshow.js`, line « Pavillon d'honneur »; owner's pick 2026-12-19, [15](15-victories-honours.md)).
  Each line is added to the target and shown as its own line wherever the target is shown (Guide, quarterly report).
  Why deeds: in the fastest-route test an all-in honest company never won reputation (0 of 28 games): trust stalled
  around 90 because the only bonuses came from new ships. With the deed bonus it wins 7 of 28 at 8.6–11.8 years, and
  the player has one thing to learn: deeds raise your trust (`docs/balance/reports/2026-12-07-victory-balance`).
- Tenders served and first calls still add trust directly: they push trust above the target for a while, then
  on-time deliveries bring it back down.
- Measured (16 AI-only games, 5 years, same seeds as main): median trust about 77 from year 2 (main: 94), from 73
  for 1–4 ships to 79 for 20+ (main: 89 to 95, same gradient: small fleets take fewer steps); at most 1 company in
  48 passes 90 (main: 42); bankruptcies 8 (main: 9). Without bonuses the reputation victory (100) was out of reach;
  the new-ship and future-contract bonuses (v0.012) are what lift the target to the cap.

**Quarterly report** ("Rapport du trimestre", owner's idea; virtue added at his request 2026-11-29): on the first day
of each quarter `monthly` calls `closeTrustQuarter`, which stores `state.trustReport = { t, rows }`: per company the
trust, its change over the quarter, reliability vs the market, the shipper with the most on-time deliveries, its
target with its parts (frozen at the close), then the virtue, its change and the cause that weighed most, signed
(`company.trustQ` counts the quarter: `vStart`, and `vBy` per virtue cause, fed by `logStanding` in `core.js`; `vPay`, the dollars virtue
added to or took from the freight of image-minded shippers, `imageK`, booked at each payment: the quarterly letter says « elle vous a
rapporté 120 k$ de fret »).
Virtue is the press image, so every company's line is public like trust. Reports saved before show dashes in the
virtue columns. `vWhy` is the cause going the same way as the change (the quarterly letter's line). The letters of April, July and October link to it (« Le rapport du trimestre » → Office → Compagnie). The
drift back to the target is silent in the top bar (`STANDING_DRIFT`): an on-time delivery never sounds like a fault.

## Virtue sources

Repeated deliveries (owner's pick 2026-12-05, after the exploit hunt found 100 t splits farming 10–15× the bonus):
a company's first delivery to a city tender earns the full trust and virtue bonus, each later one `VIRTUE_SOURCES.repeat`
(0.4) times the previous (100 %, 40 %, 16 %…; `repeatShare` in `core.js`, counter `tender.served`). Emergency aid does
the same per goods type within one call (`state.aidCalls`, kept `CHARITY.memory` days). Golden deals and other contracts
can't be split, and bargain lots already give trust once per company, so they need no counter.

| Event | Δ virtue | Where |
|---|---|---|
| Useful goods (cereals, coffee/cacao, fruit/meat, wood, mRNA vaccines) delivered on time | +0.8 dégressive | game.deliverContract |
| Golden deal or tender on clean goods | +2 dégressive (tenders: × 0.4 per earlier delivery to that tender) | game / trade |
| Tender for a city in need (`need`), on top | +1 dégressive | trade.deliverTender (`VIRTUE_SOURCES.tenderNeed`) |
| Emergency aid delivered on time | +6, × 0.4 per earlier delivery of the same goods to that call | dark.charityDelivered (`aidVirtue`) |
| Replanting a grey reef, first company only (owner's idea 2026-12-23) | +8 by paying (`REEF.payVirtue`); by sea, the +6 of an aid delivered on time | reefs.payReef, dark.charityDelivered ([09](09-sea-risks.md)) |
| Salon naval parade, each ship that parades (owner's picks 2026-12-19) | +0.5 per anchor, max +2 per ship; Pavillon d'honneur +2; the jury's favourite +0.5 above the cap | boatshow.judge ([15](15-victories-honours.md)) |
| Denouncing a dishonest shipper | +2, × 0.5 per earlier report since 1 January (`DENOUNCE_WEAR`, `denounceK`) | clients.reportClient |
| The Seven Seas Trident ([19](19-trident.md)): the granary filled, for every company that helped / Viktor's crate handed back / Grace's prize taken towards order | +5 / +8 / +15 (`TRIDENT.granary.virtue`, `crate.back.virtue`, `compassVirtue`) | trident/granary.js, crate.js, prizes.js |
| Slow steaming, mile by mile (nothing above 95 % of service speed, full at 75 %; average over the miles sailed, × sea days/10) | up to +1.2 dégressive | game.arrive (`slowGain`) |
| Clean conduct (180 days without grey/black act or spill) | +2.5/month × (1 − v/110) | honours.cleanConduct |
| Forgetting (below 50) | up to +4/month toward 50, whatever you do | honours.cleanConduct |
| Oil loaded ship departs (contract or trade, once per cargo) | −1 × (0.2 + virtue/100) | actions.launch |
| Oil spill | −(2 + liability/10 M$), max −20; −30 near a fragile-coast port or on a coral reef (`FRAGILE.virtue`) | pollution.spill |
| Call at an image port with « Coque rouillée à vue » in the logbook (owner's pick 2026-12-19) | −1 per call (`'coque rouillée'`) | game.arrive (`virtueHit`, [07](07-ships-crew-equipment.md)) |
| Sanctions fine | −8 | shady.checkSanctions |
| Rewritten papers traced (IMO number) | −10 (`PAPERS.virtue`) | shady.checkPapers |
| Caught selling dubious goods with rewritten papers | −4 | actions.sellDubious (`DUBIOUS.virtue`) |
| Parcel seized (customs or patrol) | −15 | shady / patrols |
| Bribe success / failure | −2 / −5 more | `BRIBE.virtue`, shady.resolveCase |
| Certificate of convenience bought (fake yard survey, embargoed port) | −3 (`SURVEY.fake.virtue`), also `onDirty` | actions.survey |
| Dark cargo caught | −25 (and infamy +10) | dark.darkOnArrival |
| Abandoning a ship or crew to a gang | −8 | dark.resolveSeized |
| « Semer le doute » under the table (war room) | −4 / −6 / −8 by step, × `pressK` (`'doute semé'`) | warroom.launchWar |
| Virtue paid for a war room move (under the table) | −6 (`WAR.virtue`, `'QG stratégique'`) | warroom.launchWar |
| A company in trouble bought and broken up for the war chest ([14](14-rivalry-takeovers.md)) | −10 (`BREAK.virtue`) | chest.buyDistressed |
| Pirates supplied, found by the navy ([11](11-grey-black-trade.md)) | as any dark cargo caught (and infamy +15 at loading, `SUPPLY_LOAD`) | supplies.supplyArrived |
| Scandal (under-the-table move leaked, each payer) | −12 (`WAR.leakVirtue`, `'scandales'`) + a fine of half the money it paid | warroom.leak |
| Poaching leaked | −6 | plots.poachClient |
| Hub buying an embargoed company | −10 + flag blend | takeover.executeTakeover |

Dirty acts that stop clean conduct (`onDirty`): embargo trade, parcel taken/delivered, dark job,
a certificate of convenience, any hostile move. Stains (`onStain`, reset "Sans tache"): late delivery, detention, spill, fine,
seizure, bank seizure.

## Infamy

Dark jobs +15/+15/+20, caught dark cargo +10, takeover inheritance (target public infamy × weight).
Permanent. Caps both scores; blacklist at 80; makes "Le Juste" impossible. See [11](11-grey-black-trade.md).
Secret file (owner's call): until a company is found out, dark-job infamy waits in `company.secretInfamy` with no
effect on the caps; the first dark cargo found by customs, or reaching 80 in all, makes it public at once
(`addInfamy` / `revealFile` in `sim/shadow.js`).

## Design notes (CLAUDE.md)

The economy must read trust only (reading the min crushed every risk-taker). Oil costs virtue so an
oil fleet cannot win the reputation victory. Forgetting below 50 keeps risk-takers alive.

Icon: 🤝 is drawn as a handshake with blue sleeves (owner's pick 2026-12-22; the blue chain before it was « only readable when
you know what it represents »; drawing `confiance` in `tools/icons/icons.mjs`). It means trust only: buyouts use 🚩.

Top bar (`ui/respect.js` `paintRespect`, owner's pick 2026-12-24; his ask: « help players understand how respect works from the
first sight, without explaining it. i also want those values to be understood »): the gold ★ with the reputation, then two named bars, 🤝 Confiance and 💚 Vertu, ten
cells each, lit up to the end of the **shorter** one; what the other score has beyond it is dim, it does not count, and an empty cell is dark.
The cells sit in a dark slot, the same on every material of the bar (2027-01-02, « they do not show up correctly »: on dark bars the part that does not count
shone brighter than the part that does, and empty cells vanished on light ones). The star no longer rides on the bars: it hid up to three cells, and the whole
shorter bar under about 15. A white tick stands at each cap (`trustCap` / `virtueCap`), then the score (the limiting one in red) and this month's
change (sum of `company.standingMonth`, drift included). Under them, the reputation sentence (`repQuote`) on one line, cut with « … ».
The star is as big as the sentence below allows (« could we have the star bigger? »: `STAR` in `ui/repstar.js`, painted at one dot per screen pixel). The zone has a fixed width in each language (its columns, `.hud-lanes`), so
the news beside it never move. This part is printed, never on the black tiles of the rest of the bar.
Hover (or long press): a card (`.rep-tip`), one column per score, with one word for it (`SIDES`), its cap, what it changes today (contracts closed for lack of trust, loan rate; freight of
image-minded shippers, inspections), the two causes that weighed most this month, and a last line for the reputation itself
(honest buyers under `LOW_RESPECT.from`, trusted carrier from 60 and its next step, `trustedPay`, `trustedNext`). No animal and no character there: a dog for trust and the
newspaper's parrot for virtue were tried and refused (« i dont like your dog and parrot thing »). Every figure is read from the rules, none is typed.
A click opens Office → Compagnie. The rest of the bar: [01](01-architecture.md), `ribbon.js`.

HUD feedback (`main.js` `standingFloats`): each one-off change (any source except the daily drift
`STANDING_DRIFT` = clean conduct, forgetting) is queued by cause in `company.standingPings` (`{confidence: {cause: v}, virtue: {…}}`, humans
only) and shown at once on a small pill under the reputation zone, the figure and the cause that weighed most (« −2,3 🤝 retards », 4.6 s;
owner's pick 2026-12-24: the scores moved and nobody saw why), with its sound (trust: a bowling strike `sons/confiance-plus.mp3` (1.3 s; owner's pick 2026-12-09, in place of the eagle's cry) / a man doing the Japanese cartoon crow, « ahô… ahô »
`sons/confiance-moins.mp3` (4 s, ElevenLabs sound effect; owner's pick 2026-12-12, in place of the real crow's caws), levelled together and played at the same gain; virtue: harp up / down),
even under one point. The daily drift stays silent and only shows its pill (and cause) per whole point. These sounds never overlap the
bell (owner's pick 2026-12-09): the bell, trust and virtue sounds that arrive together play one after the other, in that
order (`SEQ_ORDER` queue in `ui/audio.js`, below).

Reputation 90 with three deeds also gives a seat at the maritime council: one measure a year for everyone
([10](10-world-events.md), `sim/council.js`).

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Reputation (owner's design): two scores, to make the reputation victory harder. Trust 🤝 (`confidence`): you can be
  counted on — the whole economy reads it (premium contracts, shippers' requirements, disputes, credit, cargo loans,
  prospecting, through reputation the buyout odds against you): on-time deliveries, golden deals and city tenders served, new ports; late or damaged
  cargo, detentions, running dry, abandoned contracts, wrecks, lost disputes, hijacks. Trust vs rivals (owner's choice): an on-time delivery
  no longer adds a fixed amount (gains grew with the fleet, every honest company hit 95 in 18 months); it pulls trust
  toward a target = 82 + 300 × (own reliability − market reliability) + bonuses (it may sit up to 5 above the cap, so
  trust really reaches the cap), reliability = 1 − slips / deliveries over about ten months. A quarterly report (Office → Compagnie) shows who gained shippers' trust, and each company's virtue with the cause that weighed most. Alone it
  keeps everyone under ~90: new-ship and "future" contract bonuses (`techTrustBonuses`, `TECH_TRUST` in `sim/tech.js`) feed it through `trustTargetBonuses` in `sim/trust.js`, and so does each of the first five deeds (+3 on the target, `TRUST.deed`, owner's pick 2026-12-07: without it an all-in honest company never won, 0 of 28). Virtue 💚 (`virtue`): the
  greater good, or at least the press image ("you cannot win just by being efficient") — emergency aid, reporting
  dishonest shippers, useful goods (cereals, coffee and cacao, fruit and meat, wood), golden deals and tenders on cargo
  neither fossil nor polluting, the maritime council's contracts (trust too, [19](19-trident.md)), slow steaming (on hover of the speed strip in port, « 💚 +0,4 » beside it at sea), a slow monthly gain for clean
  conduct and, below 50, forgetting; oil spills, smuggling, embargo fines, bribes, dark jobs, dirty tricks and scandals
  lower it. Reputation = the lower of the two; it judges the reputation victory and, from 60, the trusted carrier pay (and shows as ★ next to the cash,
  the limiting score in red). Infamy caps both scores (the price of dark jobs). « Semer le doute » (war room, [14](14-rivalry-takeovers.md)) hits one: trust officially, virtue under the table; the trust comes back in ten on-time deliveries.
  Buffs for the most respected (owner's picks 2026-12-10): moral credit, each deed held forgives one late or damaged
  delivery a year (penalty kept, no trust loss, no slip: `MORAL` in `honours.js`); trusted carrier, at reputation 90 every
  shipper pays 5 % more, fixed at signing (`TRUSTED`, `trustedK`, `shipperK` in `clients.js`, read by every pay estimate).
  High reputation helps itself, for every company (owner, 2026-12-25: « The goal is not really to numb the shadow mechanic,
  but rather to let respect players to wheight more on the game (even players not focusing on respect victory). I would rather make the
  compass more more towards order than making the shadow swing less. », then « High reputation should help itself. »): the trusted carrier's pay starts at 60 in four steps, and every respected company off the
  blacklist lifts the compass under 60. A lighter dark job (−1.25 instead of −1.5) was refused the same day.
  Virtue does reach the economy through a few image-minded actors only: six customers (`CLIENTS.image`, one of
  them an oil major polishing its window) pay from −6 % at virtue 0 to +12 % at 100 (`IMAGE_PAY` in `clients.js`,
  shown on the contract, fixed at signing), and image-minded ports (`IMAGE_PORT_FLAGS`: NL, DE, FR, CA, AU, SG, JP)
  scale the chance of inspecting a worn ship from ×1.3 at virtue 0 to ×0.6 at 100 (`INSPECT_VIRTUE` in
  `incidents.js`, shown in the departure risks); detention once inspected still depends only on the ship.
  Carrying oil (crude, refined) costs virtue on every loaded departure (`VIRTUE_SOURCES.oil`, once per cargo, so the hit and its harp come as the ship sails), so an oil fleet cannot win the
  reputation victory; and a world event, the global refinery crisis (weight 1.5 in `EVENTS`, about one every 18 months,
  2 to 4 weeks: `OIL_CRISIS` in `events.js`), removes every oil contract and tender outside embargoed countries
  (signed contracts honoured), announced with its end date in the news, the important notifications and the tankers'
  Contracts tab. Owner's call to make tankers less of a safe default (they led the strategy test in every run).
  `company.mafia` is something else: the gangs' stars, port by port (`sim/mafia.js`). Knobs: `STANDING`, `VIRTUE_SOURCES`
  in `core.js`; `FOSSIL_GOODS`, `USEFUL_GOODS` in `data/goods.js`.
- Repeat reports count less (owner's pick 2026-12-24, « Build all five » on the card of the balance check): each
  denunciation of a dishonest shipper within a year counts half of the one before, for virtue and for the order of the
  seas (`DENOUNCE_WEAR` in `sim/clients.js`). On the v0.103 rules a respect leader reported about 14 shippers a year, +2
  virtue each and +13.8 points of order a year, which cancelled a shadow company's dark jobs on its own. Two reports a year
  still bring most of it (+3 of the +4 that no number of reports passes), the deed « Lanceur d'alerte » still counts every
  report, and the shipper loses its reliability in full each time.
  The count starts fresh every 1 January (owner's « let's go », 2026-12-25). Counted over the last 365 days, as built first, it never came
  back for a company that keeps reporting: every report, even one worth nothing, pushed its next full one away. 343 reports in two games
  moved the order of the seas by 9 points, nearly all in the first year ([history](../balance/history.md)). Now about +4 virtue and +2
  points of order a year, however many reports.
- Low reputation and honest trade (owner's picks 2026-12-24, after the full-game playtest): « we give huge debuffs to players that
  have low respect. Let's make sure that legal trade is not interesting if you have low respect. (illegal trade doesnt care) ». He
  picked « under 40, −5 % per 10 points » among three scales, then: « I like your A, but i think Shadow should have a way out,
  provided they play their path », and « What if we just counted the sum of their silver stars (after all, it's their own
  reputation system) ». Asked whether the stars also count in the 22 ports without a gang (24 of the shadow players' 35 best honest
  trades were sold there): « I'm tempted to say A [yes, everywhere], but we need something to explain it », hence the gangs' shell
  companies ([11](11-grey-black-trade.md)). On the sale price only: reading reputation for the whole economy once crushed every risk-taker (see
  above), so contracts and the bank do not move. Replayed on the playtesters' own honest trades, the profit of a run of trades
  fell by half to three quarters at 30, to about nothing or a loss at 20, to a clear loss at 10. The value of a star (3 points)
  comes from 52 computer games on the v0.103 rules: shadow players spend nearly all their time under 40 (median 5) with a
  median of 12 stars (at least: best star per country); without stars they would lose 15.9 % on average, with them 1.3 %
  (4 % in the second year, 1 % by the fifth). Players of the other paths under 40 hold almost no star and keep most of the loss
  (sole master 5.9 of 6.5 %, legend 4.3 of 6.5 %). At 2 points a shadow company would still lose about 4 % in the tenth year; at
  5, four first parcels in four cities would lift a reputation of 20 out of it. A flag's starting virtue puts a few home ports
  under 40 on day one: Es Sider loses 3.5 %, Nampo 3 %, the Russian ports without a gang of their own 1 %, Puerto La Cruz 0.5 %,
  on honest goods only, until virtue drifts back up. Not balance-tested.
- Slow steaming counts every mile (owner's pick 2027-01-01, after « Slow on arrival only is an issue »: « Yes, every mile counts » among three).
  Until v0.116 only the speed at arrival counted: a coaster from Rotterdam to Algeciras at 50 virtue earned +0.45 slow all the way (6.6 days),
  +0.64 at full speed then 6 knots for the last twelve hours (4.7 days), and nothing when it hurried on the last day. Now: +0.45, +0.01 and +0.33. A voyage
  at one speed earns what it did, so nothing moves for computer companies, which never change speed at sea. The figure beside the strip
  on the Voyage tab is the virtue on arrival if the ship keeps that speed. A ship already at sea when an older save loads counts her past miles at the
  speed she has then (`fillDefaults`). Not picked on the same card: slow all the way or nothing. Not balance-tested.
