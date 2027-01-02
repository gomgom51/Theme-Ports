# 14 · Rivalry: the war room, shady tools, takeovers

Files: `sim/warroom.js` (the war room: moves, resources, contests, defences, computer players), `sim/owntools.js`
(« Pour votre propre victoire », the tools of the second row: shared price and limits), `sim/investors.js` (call the
investors), `sim/raidmoney.js` (who pays what in a takeover: cash, war chest, investors), `sim/navy.js` (call the navy), `sim/chest.js` (the company in trouble and the war chest), `sim/reopen.js` (reopen a record), `sim/proofs.js` (the proof a record asks,
shared by the inquiries and the reopened records), `sim/plots.js`
(informant, tip-offs, shipper poaching, queued notes), `sim/takeover.js` (takeovers, bids, claims, AI). UI:
`ui/rivals.js` (`rankingTab`, the page of the domination medal 🚩 on the control panel: its notices, its claims), `ui/companylot.js` (each rival there, a company for
sale), `ui/companyoffer.js` (the window where the offer is made), `ui/quays.js` and `ui/companyquay.js` (their pictures), `ui/worthchart.js` (the net worth chart), `ui/warroom.js` (the « QG stratégique » tab,
id `concurrents`, the Office's last tab: its own room, a big tactical-screen table seen at an angle, with your defences,
what targets you, the rivals' files, the five moves and the second row; important notifications; the pawn and inquiry lines on the honour cards),
`ui/owntools.js` (the second row and the order sheets of its three other tools), `ui/investors.js` (the investors' order sheet and line), `ui/wartable.js` (the table's live screen: world map, ships, radar), `ui/wartridents.js` (your tridents on the console), `ui/plots.js` (informant, tip-offs, shipper poaching). Every move is announced to its target the same
day with what it does, what to do about it and until when (rule 1). The attacker's screens say « il perd » (`effectText`), the target's note
« vous perdez » (`hitText`): two wordings, never one reused for the other.

## The war room (`sim/warroom.js`, « QG stratégique », English « War room »)

Owner's pick 2026-12-20 (option A of the campaigns rework): the campaigns were « multiple thorns on the side rather
than real leverage », the AI spammed them, parrying took informant clicks instead of investment, and some victory paths
felt them while others did not. The war room replaces them (and their joint invitations and parry) with five moves
against each rival, paid in the game's resources. Numbers approved by the owner 2026-12-20 (« Yes, build it » on the page
https://claude.ai/artifact/71zUsvn7j4AtynwKfd6XRu, section numbers). Not balance-measured.

### The five moves (`MOVES`, `MOVE_OF`)

Four aim at one path to victory each; the fifth at money. `MOVES` also holds two tools of the second row, `vente` and `rouvrir`,
because they are recorded in `state.war` like the moves; they have rules of their own (« For your own victory », below):
everything here about ways, kinds, steps, defences and partners is about the five. The target's progress on the aimed path shows on each card
(`pathFrac`); the lamp of the button aimed at its most advanced path glows (`.war-card.aim`). Each effect gives the leader something to do (owner's
rule: never slow a victory with waiting time).

| Move | Aims at | Effect by step (×1 / ×1.5 / ×2) | What the target does |
|---|---|---|---|
| 🏆 Contester un record | Compagnie légendaire | an inquiry into one record it holds; proof = the counts below × the step (rounded up) | proves the record again; its legend countdown waits while fewer than five of its record places are free of any inquiry (`legendFrozen`, `legendClear` in `victory.js`), never restarts. Six months already held don't win meanwhile either (`waits` in `victory.js`, fixed 2026-12-29: the win fell the day the last stunt came in) |
| 🌟 Semer le doute | La plus respectée | trust (official) or virtue (under the table) −4 / −6 / −8 (`WAR.doubt`; × `pressK`, « Grand pavois » halves it) | during its 100 hold, the hold waits until it is back at 100 (`c.doubt`), no 30-day grace lost; no win meanwhile, even with six months held (fixed 2026-12-29). Official: ten on-time contracts give the trust back (`TRUST.answer`, [13](13-reputation.md)); the screen counts the ones left |
| 🚩 Barrer ses rachats | Seul maître à bord | −15 / −22 / −30 odds points at the vote of its next buyout offer within 6 months (`c.voteMalus`, `takeoverOdds` part `barred`) | offers about 19 / 28 / 38 % more, or waits out the six months |
| 🗡 Faire tomber un contact | La flotte fantôme | one gang star lost in one country (its top star there, every port at that level: `loseStar`), only on a company with ✮4 in all four countries, and once per country in the game (`contactFlags`, `company.contactHit`); ×1.5 also the order of the seas +4 (`WAR.order`, `moveOrder 'contact'`); ×2 two countries | wins the star back with any `MAFIA.regain` (2) missions for that gang, parcel, favour or dark job ([11](11-grey-black-trade.md)); the shadow countdown waits until then (`c.contactDebt`, `shadowFrozen`) |
| 💣 Frapper ses affaires | every path (money) | loses 2 / 3 / 4 × the money price (`WAR.hit`) on its ships, in two hits within 30 days; under the table × (1 + Mafia ties) | nothing to undo: counted against it for a claim |

A move with no target (no record held, nothing left to contest, a blacklisted company that buys nobody, a company
without ✮4 in all four countries or whose four contacts have already fallen, no ship) shows why on its card (`moveWhy`). With no resource ticked, the effect line reads « Rien pour
l'instant : choisissez ce que vous payez. » (`effectText`, before « Rien : sa défense l'arrête. »).

**Contest proofs** (`PROOF` in `sim/proofs.js`, about a quarter of each record's bar, named targets where a count would be too easy;
owner's revision 2026-12-20, « 3 goods… I can do this year 1 », « designated ports »):

| Record | Proof (× step) |
|---|---|
| Ponctuel | 80 contracts on time in a row (a late one resets the proof) |
| Le brise-glace | 8 real voyages from or to an ice port |
| L'ami des villes | 5 tenders won |
| Le coup de l'année | 1 voyage at 90 % of its best profit |
| Tout ce qui flotte | the 5 goods it carried least (named at opening), each on a real voyage |
| Toutes les escales | business in 7 named ports, one per sea first (`regions.js seaOf`), among those open to it |
| Flotte complète | 2 real voyages for each family of its fleet |
| L'armada | 2 real voyages for each ship, fleet never under the record's size (below it, the proof starts over) |
| Tout l'avenir à bord (PR 309) | each of its 6 goods of the future again, ¼ of the record value in tonnes |

« Real voyage » = the records' own rule (`onTripPaid`: half full and paying). The proof is counted by the same hooks as
the records (`honours.js`: `onDelivered`, `onTenderWon`, `onVoyageProfit`, `onTripPaid`, `onPortDeal`; reading the
plain field `company.contests`). Once proved the record cannot be contested again while that company holds it (owner:
« You cannot have one record contested more than once »; read as once per holder, a new holder can be contested); an
inquiry ends with the record if it changes hands. Not struck off, never a deadline (owner's pick: « The count down
should be suspended by contesting. If he really wants to tick back, he needs to perform the required action »).
Since 2026-12-24 (owner's pick) the countdown only waits for a record it needs: with five record places free of any inquiry
left, an open one changes nothing (a double record is two places). `contestStops` says before the move whether it would stop
it, and so do the effect line, the target's note and the honour card; the war room opens on a record whose inquiry stops the
countdown, and the advisor names the move only when one does (`blockBites`). One attacker per lever still holds, so an
inquiry that stops nothing also keeps the other rivals from contesting until it is proved. On 2026-12-26 that
shielded the Legend during its last six months in 17 of its 18 wins over 48 expert games (about ten free days in the other) ([history](../balance/history.md)).

### Paying: two ways, fourteen resources (`ROUTES`, `RES`, `resChoices`, `resCost`)

Each move is paid **officially** (public: your name in the target's notice and in the news; not a dirty trick, no leak)
or **under the table** (a rumour without your name; `WAR.leak` 30 % to leak on a random day 3–30: each payer loses
virtue 12 and pays a fine of half the money it paid, both names in the news, the target learns who; a dirty trick
for « Le marionnettiste » and « Le Juste »). Against a blacklisted company, under the table is clean: no leak, not a
dirty trick.

Pick one to three kinds from the move's list for that way; each kind costs the same, base or booster. One kind ×1, two
×1.5, three ×2 (`WAR.mult`, the same steps as the proofs: `PROOF_MULT`). A computer partner can pay the money as one kind (`partnerAnswer`, below).

| Move | Official | Under the table |
|---|---|---|
| Contester | money, a record in pawn, trust | money, virtue, a misdeed in pawn |
| Doute | money, a deed in pawn, trust | money, virtue, infamy |
| Barrer | trust, a buyout attempt, a ship slot | money, virtue, a misdeed in pawn |
| Contact | money, a ship on loan, a deed in pawn | a gang star, money, infamy |
| Frapper | money, a ship on loan, a shipper's loyalty | money, a crew's experience, a ship's wear |

| Resource | Cost (`WAR`) |
|---|---|
| Money | 2 % of the target's assets (`assetWorth`), 5 M$ counted at least (`share`, `worthFloor`) |
| Trust / virtue | −4 / −6 (`'QG stratégique'`, not a trust slip) |
| Infamy | +10 into the secret file (the forecast says when it would cross the blacklist line) |
| An honour in pawn (deed, record, misdeed) | its perk off for 6 months (`pawnDays` 180; `company.pawned`, read by `hasDeed`, `holdsRecord`, `holdsEvil` in `perks.js`); it still counts for victories, image and the council |
| A buyout attempt | one less (`pact.buys`) |
| A ship slot | the pact limit −1 until the June meeting (`pact.lent`, given back by `pact.js outcome`) |
| A ship on loan | a free docked ship out of service 60 days (`busyWhat 'mission'`, map status « En mission pour le QG stratégique ») |
| A shipper's loyalty | the most loyal shipper −3 |
| A gang star | one star at a chosen city (never under ★1, nor ★2 at home: `loseStar`) |
| A ship's wear | −15 condition on a chosen ship (`damage`) |
| A crew's experience | one step of experience on a chosen ship (`crew.js dropStep`: a spent point gives back its weakest skill, briscard last) |

### For your own victory: the second row (`sim/owntools.js`, `ui/owntools.js`)

Owner's ask 2026-12-25 (« i think everyone should have a tool that costs resources to help »): under the five moves, one tool per
path to victory, open to every player whatever they aim at. Appeler la famille (« La flotte fantôme », [11](11-grey-black-trade.md)) keeps its own
prices and rules; the three others share theirs, approved by the owner on 2026-12-26 (« yes it works »; the investors on 2027-01-01), not
balance-measured:

```
price : 5 % of your company's value (OWN.share × netWorth), cash, lost if you fail
when  : office level 3 (TAKEOVER.minLevel), once a year per tool (OWN.every, company.toolT), never on the blacklist (`ownWhy`)
```

The picked tool stays when you open another rival's file (`app.ui.warTool`); each of the four victory pages has
the same push button to its own tool in its header, on a strip of the room's steel console marked « QG stratégique » (`toolKey`, [15](15-victories-honours.md) « The victory pages »). While one runs, its sheet shows where it stands instead of the order.

### Calling the navy (`sim/navy.js`, `NAVY`)

Respect's tool (`libere`, « Appeler la marine »): the navy's operation of [10](10-world-events.md) « Pirates against the navy », started
by you instead of waiting for its call. Same three cargoes, same two months, same reward; only the price differs (5 % of your value, once
a year, `OWN`; nothing when the navy calls you). When its call is waiting, the same sheet answers it (« Aider la marine » / « Refuser »).
It replaced « Libérer un port » (2026-12-26, four aid cargoes in 4 months, the gang gone a year) on 2026-12-28: the gang port is now
one of the two kinds of target.

- The sheet (`navyOrder`, `ui/owntools.js`): the nine pirate seas, then the 15 gang ports outside the four embargoed countries
  (`freeablePorts`), each with why not (`navyRows`); once a target is picked, the three cargoes with their tons, ports and freight, before
  you commit (`navyPlan`, worked out once per game day and again when the fleet changes). While it runs: where each cargo waits, or the ship that carries it.
- The sheet says whether it counts for « La plus respectée » (`forRespect`): yes once your countdown runs, and how many of the two are done; before, that it will only count from then.
- One opportunity card for the operation, seen by you alone; an important notification with the deadline, orange in the last month.

### Reopening a record (`sim/reopen.js`, `REOPEN`; proofs in `sim/proofs.js`)

Owner's pick of the tool for « Compagnie légendaire ». The four collections stay out of it (his rule of 2026-12-22: they stay with the
first), and so does « Le grand capitaine », won only at the Seven Seas Trident ([19](19-trident.md); `keeps`).

```
which  : one of the five size records (`SIZE_IDS`: L'Armada, L'ami des villes, Le coup de l'année, Réglé comme une horloge, Le
         brise-glace) held by the rival, not under an inquiry, of which you have done at least half (half 0.5)
stake  : one of your own size records, left as a guarantee, neither in pawn nor under an inquiry (`stakesOf`)
proof  : the counts of a contested record: step 1 for the holder (holder), step 2 = × 1.5 for you (by); « Le coup de l'année » asks 90 % of
         the record for both; « L'Armada » a fleet of the record's size or of the best one the company had, if smaller
time   : 6 months (days 180). Until then neither record counts for the Legend, for either (`legendClear`), nor can be contested or
         pawned; perks stay
first  : you: the record is yours. The holder: it keeps it and takes your guarantee. Same day: the holder. Nobody: nothing moves, your
         money is lost
void   : a third company takes the record, or the rival is gone: your money back. You beat the record the ordinary way meanwhile: won
```

- A record won this way keeps the old holder's value as the bar, plus one proof for the ones that count up (`EXTRA`, `moveRecord`,
  `duel` on the record), so that the old holder does not take it back at its next delivery; the page says « à battre : plus de … ».
- Public (news, and a `threat` note to the holder with both proofs and the date), not a dirty trick, no defence covers it. The sheet
  warns when your own Legend countdown would wait. State: a `state.war` record (`move: 'rouvrir'`, `record`, `stake`, `price`, `until`,
  `done` `won` / `lost` / `none` / `void`) and one proof per company (`company.duels[record]`). `reopenDaily` settles it.
- Computer players (`aiReopen`, weekly in `Expert.defend`): only when one record place is missing for their own Legend, or when it
  stops a Legend that has its five; and only if they can prove it in 5 months (`aiMonths`) and in 90 % of the holder's time (`aiLead`,
  `proofMonths`). Never when their own countdown would stop. Companies without a brain do not use it.

### Calling the investors (`sim/investors.js`, `INVEST`; the money in `sim/raidmoney.js`)

Sole Master's tool (`investisseurs`, « Appeler des investisseurs »), owner's « Yes replace » of 2027-01-01, in the place of « Forcer une vente » (v0.107 to
v0.116). Not balance-measured. Price, yearly limit and blacklist are those of the row (`OWN`, above).

```
brings : 30 / 60 / 100 % of your company's worth that day at office level 3 / 4 / 5 (INVEST.share, investShare; half at every level until
         2027-01-02), counted before the price is paid (investMoney), for 90 days (days)
when   : from January of the third year (from 2), office level 3, a takeover attempt in hand, no offer of yours waiting for its vote (`investWhy`)
size   : their money counts in `sizeRatio` when you go after a rival, like the war chest
pays   : only what you lack for ONE takeover's price: your war chest first, then your net cash, then them (`lentFor`, `payRaid`).
         Never the 3 % fee, an embargo fine or a claim: those are yours, in cash (`raidCash`)
debt   : with them in the room your debts no longer eat the offer; the credit limit holds it instead: they refuse an offer that would leave you
         owing them money AND above your limit the day after (`debtAfter().over`, read when the offer is made, not on the day of the vote)
after  : the same day they are paid back with the target's cash and the ships you sell on, the rest goes on your debt (`repay`)
nobody : bought within the 90 days, they leave and the 5 % is lost; an offer already made keeps them until its vote (`investorsDaily`)
```

- **The state** is `company.investors` `{ money, t, until }` or null. The money is never in your cash: not in `netWorth`, so the ranking, the bank, the
  shareholders' promise, the reports and the victory % do not see it (`alone(c)` = the same company without them, for what must not move while they are
  here: closeness, the computer's plans, the Trident's aims), and a rival who measures you does not either. The price is booked `rachats`, outside the
  profit, like every takeover cost.
- **The vote and the attempts do not change**: no attempt, no investors. A refused offer keeps them if their 90 days still run.
- **The ships**: the offer window starts with the ships to sell on for the offer to fit the limit, if any (`sellToFit`); the player unticks or adds. A
  computer buyer passes the same list with its offer.
- **The others** (rule 1): the call is in the news for all; a human company that their money brings within reach is told the same day with the buyer's
  size and the odds of its best offer (`takeoverRisk` note), and an offer still leaves it its 30 days.
- **Computer players** (`aiInvest`): conquerors and the « Seul maître à bord » brains call them only when nothing can be bought without them, with twice
  the price in cash (`aiCash`), and when their money opens an offer of at least 30 % they can pay that same day (`withInvestors` tries it without
  changing anything); the offer follows at once.
- **On screen** (`ui/investors.js`): the first button of the second row; its sheet shows each rival with your size before → after and the odds at +100 %,
  the sum, the date, and who is paid back how. While they are here: a lamp on your card of the 🚩 page (`purse`, `ui/companylot.js`), a line in the
  important notifications, and in the offer window « dettes A → B, limite C » with the reason when they refuse.
- **Saves from before**: a forced sale still waiting is cancelled and its buyer gets the money and the 10 virtue back (`migrations.js`); every `vente`
  record leaves `state.war`. The extra points at the vote of ships already taken are gone with it.

### Limits, defences, partner

- Partners of a summer at the Trident (*Strange partners*, [19](19-trident.md)) can't strike each other, nor help a strike on each other, until
  31 August (`matesOf`).
- The same move by the same attacker on the same target: once every 6 months (`WAR.every`, `company.warT`).
- One attacker per lever (target × move) at a time (`leverOf`): at least 30 days (`leverDays`), then as long as the
  effect lasts (`stillOn`: an open inquiry, a doubt during the hold, a star not won back, the barred vote not yet used,
  Frapper's hits not yet landed).
- **Defences** (Office purchases for a year, owner's pick « no cash parry → yearly defences »): Avocats (official moves),
  Service de presse (Semer le doute, either way), Sûreté (under-the-table moves). Each costs 1 % of your net worth
  (`WAR.defence`), lasts 365 days, and takes a move it covers one step down (one step at most: they do not stack;
  `shieldOf`). A move taken to step 0 does nothing (the forecast says so before paying). Bought at the top of the tab.
- **Partner** (« everyone can team up »): a computer rival pays the money as one kind. It says yes unless it is virtuous
  and the target is not blacklisted, has less than 3 × the price in cash, already played that move on that target in six
  months, or the target is not ahead of it (richer, or ≥ 60 % of a victory). Another human cannot be invited.
- Every payer records its cost on the target (`onHostile`, `hon.attacks`, a year; for Frapper its money value) for a
  claim and a ruin; Frapper's hits count toward « Le fossoyeur » (`onDealt`, shared with a partner).
- A takeover closes the bought company's moves and those against it (`takeover.js closeAffairs`, reading `state.war`).

### Notices (rule 1)

The target gets a `threat` note the same day (`warId`; toast with « QG stratégique », auto-pause): official, the
attacker's name, the effect and what to do; under the table, a rumour (an informant tells who). Both sides see open
moves in the important notifications (`warAlerts`; urgent when a countdown waits) and on the table: a red strip per
move against you on the defence that can weaken it (`GUARD`: lawyers for an official move, security for one under the
table; the effect on hover), « coup en cours » stamped on the rival's file and your running moves on its
order sheet. The honour cards say « En gage … » and, for a contested record, the inquiry and its
proof (`honourWarLine`). The victory pages say « en attente » while a countdown waits.

**Hit scenes** (owner's ask 2026-12-07: "people that pay to see another player fall need to see it"): Frapper's hits
are booked on a real ship of the target: officially a price war (`fret`, variant `price`), under the table bought
officials in a port with corruption > 0.15, paid pirates at sea bound for a piracy zone, else sabotage docked or at sea
(`sinistres`). Each payer's `campaign` note carries `hit` and `campaignFilm` (`ui/notes.js`) plays scene `campaign` with
`variant = hit.kind` (`campaignSceneOpts`, `CAMPAIGN_TITLES` in `ui/notes.js`), always on the target's real ship in its
colours and under its flag. On the Mafia's films your agent (trench coat, soft hat, dark glasses, `agent` in
`ui/scenes.js`) is the same man in every deal; the price war has a bare-headed salesman (`salesman`). `sabotage`: night
quay, a frogman, a ×3 close-up of the charge, blast, smoke, a black rose on the water. `sabotageSea`: sand poured into
the fuel filler, the ship coughs black smoke and drifts with a distress light. `pirates`: at dusk your agent hands an
envelope to a pirate chief, then two speedboats grapple the ship and a red flare goes up. `officials`: an envelope slid
across a port clerk's steel desk, then a barrier drops in front of the ship. `price`: its booth, your salesman
whispers to the queue and the coins drop off its price board. `press` (a caricature poster) is still drawn but no move
plays it today. Payers only. ☰ → Scènes « Vos coups contre une rivale » (`KEYS.campaignScenes`).

**The room** (owner's asks 2026-12-21: « it should animate the office image towards a specific room, where we can see
the options on a big table. The POV should change »; then « not perpendicular from above », « a strategic table that
is like a screen having a deep blue background with a few displayed tactical representations (a bit military style)
»): the « QG stratégique » tab of the Office (`officePanel`, `def.table`) shows, instead of the office, its own room
seen at an angle from the table's long side: the far wall with four big-port clocks under their lamps, four chairs,
the table whose top is a deep-blue tactical screen, its near edge and our side of the room (table legs, foot rail,
floor; no seats: we are standing there). `stage` in `ui/warroom.js` frames it for the panel (`STAGE`): the papers lie
against the near edge, all inside the screen (`ROOM.far`, the first row they may reach), tilted so that their sides
run towards the table's vanishing point (`tilt`, `eye`: the eye's distance as a share of their height, so the farthest
one is always a fifth smaller), and the height left over goes to the wall above (`up`, 40 %) and to our side below,
never to bare screen; the room scrolls with the papers when they do not fit. Redrawn finer in the same place, view and
darkness on 2026-12-24 (« just a bit fancier »). The room is painted in advance like the office's
(`tools/office-rooms/war.py`, Blender, then dither and ink; files `web/img/office/qg-<level>[b].webp`, the screen left
transparent, `b` while blacklisted; `c` with the tridents' console, `cg` its globe), its floor, panelling and chairs following the office level (`LOOK`: concrete and
painted blocks with plain green chairs; planks and red tufted chairs; herringbone and green chairs; burgundy carpet,
mahogany and cream chairs; marble, black wood and white chairs), never blue next to the screen (owner's ask: « switch
the floor's color … too close from the table color »). From your first Seven Seas Trident on, a long low console with a
dark felt top takes the place of the four chairs and your tridents stand on it (`ui/wartridents.js`, [19](19-trident.md)). In the hole, `ui/wartable.js` paints the live screen
(`paintTable`, 15 pictures a second, 1.2 ms each; one still picture with animations off): the world map in lines of
light (Mercator, seen at the table's angle), the ports, the game's real ships at sea (`tableUnits`: yours cyan arrows,
each rival's as diamonds in its company colour) and a radar that turns from your home port and lights each ship as it
passes; the ships and home port of the rival whose file is picked are locked in amber brackets. `warRoomBackdrop` lays
the two together. On the table (`warRoomTab`), papers laid down and tilted with it: your three defences
(`defenceCard`), an object and its paper each: scales on law books for the lawyers, a typewriter for the press office,
a brass padlock for security (`tools/office-rooms/warobj.py`, `web/img/office/qg-<defence>.webp`), really there once
hired and only drawn in light by the screen before (`…-0.webp`), with what it does and its price or its end date; one
file per rival (paper clip, the leader's portrait or the company's picture, its best path and %, « coup en cours »
stamp), then a « 🚩 Classement · rachats » link; the five moves for the picked file (`app.ui.warTarget`, by default the
rival furthest on a path: `warTarget`) as ivory push buttons in a steel console strip, and the order sheet (way, what
you pay, partner, strength, effect, risk) beside « Lancer », one more push button of the same make with a red lamp,
alone in its own steel box. Under the moves, a second, lower strip holds the four tools of « Pour votre propre victoire »
(`ownRow`), each lamp in the colour of its victory. The sheet keeps the height of its longest text (`.war-order` `min-height`, measured over
every move, way, partner and record in both languages: measure again when a text grows), so « Lancer » never leaves
the lower right. Who pays the money (« payé par … ») is chosen on the money's own line; the strength reads 1x, 1,5x,
2x in bold, the kinds in small. Each button carries a round lamp in the colour and texture of the victory it aims at
(`data-vic`: legend, reputation, domination, shadow; money = « le plus riche » green); pushed, it sinks and lights
from inside in that colour, its glow spilling on the console (`--lit`, `--lit-hot`, `--lit-glow` per path; reputation
lights white with a gold rim, « Lancer » red while its question is open), and it clicks like a cassette recorder's
stop key (`press` in `SAMPLES`, `ui/audio.js`: the owner's Pixabay file, `web/sons/qg-bouton.mp3`); the others stay
up. A chosen file, way or resource fills navy with white text like everywhere else, the file edged in white to stand
off the blue screen (`--war-pick` in `style.css`; owner, 2026-12-24: « The menus using yellow for selected elements is
kindof bothering me »); the effect stays navy, never red, on the attacker's side. Styles `.war-*`.

**Entering** (owner's ask 2026-12-21, « not when opened directly »; airlock sound picked by the owner): from another
Office tab, the office splits down the middle like airlock doors, which jolt as they unlock and slide apart on the
airlock sound (`sons/qg-sas.mp3`, the second sound of Artninja's Freesound 813566, CC BY 4.0, credited in
`credits.js` and `sons/LISEZMOI.txt`); the room behind comes forward and lights up, then the papers drop on the table
(`warEnter`, `MOTION.warRoom` 1150 ms in `ui/motion.js`; `def.enterTab` replaces the tab wipe, only when the tab was
clicked: `viaTab` in `main.js`). Opened from a toast, an alert or the Classement, it shows at once, silent; off with
reduced motion.

### Computer players

- **Leaders and expert players** (`sim/brains/base.js warMove`): one move a quarter at most (`WAR.aiEvery` 90 days,
  `company.warLast`), against the rival they counter (`counter.js counterDay`: the move of its path, 1 + round(2 × effort)
  kinds) or one whose victory is imminent (`defend`: three kinds). They pay with what their own path does not need
  (`AI_PAYS`: reputation never trust, virtue or infamy; legend never a record; sole master never an attempt or a slot;
  shadow never a gang star), by their preferred way (official, shadow under the table); the money at most `R.campaign`
  of their cash (their risk appetite), from the plan's purse. The conqueror's `pushDebt` plays « Frapper ses
  affaires » at step 3 on the rival it brings closest to a claim (owner's open AI pick 8 folded in). A legend brain
  counts a proof step as a gain (`proofGain`) and steers to an inquiry's named ports (`proofPorts`). Monthly, a
  defence when a move hit it within the year or when only the end of a victory is left (`nearWins`, `aiDefence`): the
  press office first for respect or after a doubt, then what covers the last hit, else lawyers.
- **Only when the move stops something** (`moveBites`, owner's go 2026-12-23): `warMove` waits for it, so the quarter and
  the one contest per record are not spent early. A doubt from the target's fifth deed (before, its reputation is capped
  under 100, `trustCap`) or during its hold; a contest from five record places or during the countdown; a bar when its
  offer waits for the vote or it could make one today (`canTakeover`); a contact when it has ✮4 in all four countries and one
  has not been hit yet (`contactFlags`; from a single country until 2026-12-24). « Frapper
  ses affaires » always counts.
- **The new experts** (Hard, Very hard; `planner.js warMove`, `warRecord`, `warCash`, 2026-12-25) add these habits: « Frapper ses affaires »
  waits when a rival's victory is imminent and its own move could be played within the quarter; a contest names the record slowest to
  prove again among those that really stop the countdown (`contestPick` in `brains/records.js`; the other brains take the first of
  the list), and waits when none does; against a countdown the money may come from all their cash above the floor.
  « Semer le doute » waits too when a Legend that can be contested would finish first, and the inquiry's price is kept in cash a month
  ahead (`legend`, `chest`, [16](16-ai.md)); a ship bought on credit can still take that cash (seen in one game).
- **No move a defence stops** (`aiPlan`, same day): a defence in front means one kind more, up to three, and no move at
  all if it would land at step 0. « Barrer ses rachats » does not pay the extra kind (buyouts already fail most votes).
- **Other computer companies** (`aiWar`, monthly day 15, `game.js`): one move a quarter at most, a 6 % chance a month
  (conqueror ×3) × the style's `attack`, at most 33 % (`AI_WAR`). Target: the most advanced rival among
  those with only the end of a victory left (`nearWins`: the tests above, plus a rival already out for sole master, and
  the blacklist with ✮4 in all four countries for the shadow fleet; its path's move), else a conqueror's weaker prey or the richest rival (≥ 80 % of its worth) with Frapper. A virtuous company
  only targets the blacklist, officially, never with virtue, infamy, misdeeds, stars, wear or crew; one with gang
  stars plays under the table. Money first, two kinds when its cash is 8 × the price; difficulty misses apply. Monthly
  `aiDefence` with a tenth of its cash.

Saves before version 10 lose their running campaigns and invitations quietly (`migrations.js` step 10).

## Other shady tools

- **Poach a shipper** (`poachClient`): `(150 k + 60 k × loyalty) × rel/70`; the rival's loyalty → 0,
  its reservations cancelled, yours +2; 15 % leak (virtue −6).
- **Informant** (`buyIntel`, ship in that port): `60 k + 60 k × (1 − corruption)`; reveals the war room moves
  against you (with who: under-the-table moves become known) and rival ships carrying parcels. Icon 🐀, the dock rat (owner's pick 2026-11-30, "a rat" =
  a snitch; replaced the 👂 ear), on the docked ship's « Un informateur dans ce port » link and the port page
  heading (`ui/plots.js`).
- **Tip-off** (`tipOff`, with a confirm): rival parcel ship searched at ≥ 80 % for 60 days; informant reward 15 % of
  the fine. The victim hears a rumour and may jettison. Refused, like the dark cargo's below, while the ship's company has
  bought customs (« Douane achetée », [11](11-grey-black-trade.md)).
- **Dark cargo tip-off** (`tipDark`, owner's pick 2026-12-09, « reasonable »; `TIP_DARK`): the informant also lists rival
  ships carrying dark cargo (big jobs included). Reporting one costs 3 M$, gives +2 virtue, and for 60 days multiplies that
  ship's customs odds by 1.5, capped at 60 % (never lower than without it; `tipK`, read by the roll, the offers, the ship's
  screens and the AI). Once a year per rival (`company.tipT`), one active tip-off per target company; on a big job the
  watch and the tip-off don't stack (the higher counts). The victim gets a `threat` note and an urgent line with the new
  odds. A virtuous AI reports the dark cargo of a blacklisted rival half way to a victory (`aiPlots`).

## Takeovers (`TAKEOVER`): the size rule and the shareholders' vote

Owner's pick 2026-12-01, after the share slices were judged too complicated and too central ("you have to care about
who buys who"). One move, one question: are you big enough? The owner kept these numbers as built on 2026-12-04
after two measured builds (`docs/balance/history.md`). Since 2026-12-20 a buyout is one of the two doors of "Sole master
on board" (buy or break every rival, [15](15-victories-honours.md)); the other is the claim on a rival in debt beyond its
credit limit (below).

**Shareholders' vote** (owner's design 2026-12-17, "we need to nerf the buying of competitors"; "why would shareholders
sell you if you just offer the value they hold?"; "high infamy is like almost impossible to buy out"; "this will keep
this mechanic inside the game, but will not allow some player that scaled instantly absorb others without any
drawbacks"): the buyer picks an offer, pays a fee on every try, and the target's shareholders accept with odds shown
before the try. Not balance-measured.

Net worth here is assets plus image (honours held, owner's pick 2026-12-09, [12](12-finance-bank.md)): a company with
4 deeds needs a buyer worth 2.6 times its assets, 3 times from 5 honours, and costs that much more.

```
size   : netWorth(buyer) ≥ 2 × max(1 M$, netWorth(target))                      (size, sizeRatio; 2.5 until 2026-12-24)
offer  : k from +20 % to +100 % above net worth, steps of 10 % (offerMin, offerMax, offerStep; OFFERS, offerOf)
price  : max(1 M$, netWorth(target)) × (1 + k) × (1 − hub discount), never below net worth   (takeoverPrice)
         paid in cash only if the shareholders accept
fee    : 3 % × max(1 M$, netWorth(target)) per try, paid at once, lost either way (fee, takeoverFee; books 'rachats')
odds   : clamp(0.8 k − shield(rep(target)) − shield(infamy(target)) + 0.2 (rep(buyer)/100 − 0.5) − 0.005 infamy(buyer) + 0.1 refused, 0, 0.9)
         refused = this buyer's offers these shareholders already turned down (odds.worn, refusedBy, company.swayed), for the whole game
         both infamies count up to 100 (odds.infamyMax, 2026-12-24)
         target on the blacklist: infamy(target) − max(0, rep(buyer) − 50) goes through the shield (odds.cleanFrom,
         clearedInfamy, 2026-12-25). Target ★10 at infamy 100 or more, +100 %: 17 % at buyer ★50 or less (minus its own
         infamy), 30 % at ★55, 42 % at ★60, 57 % at ★70, 62 % at ★80, 67 % at ★90
         (odds, takeoverOdds; rep = the lower of trust and virtue; infamy = the PUBLIC part, the secret file counts
         only once revealed; shield = repShield: 0.3 point per point up to 85, 2.3 per point above; the target's infamy
         on the same scale since 2026-12-20, owner: « Like trust », −1 point per point before). Examples: target ★80,
         buyer ★90: +50 % → 24 %, +100 % → 64 %; target infamy 50 and ★40: +50 % → 21 %, +100 % → 61 %; a blacklisted
         target (infamy 80, ★20): +100 % → 70 %; the same at infamy 100 or more: 64 % (58 and 22 % before 2026-12-25)
wait   : after a refusal, no new offer from that buyer to those shareholders for 90 days (waitDays; company.bidWait), then 10 points more
gauge  : (sizeRatio − 1) / (size − 1), 0…1 (sizeGauge): the ten tiles of the buyout box
```

Conditions (`canTakeover`, in this order): the buyer not on the blacklist (`outOfTakeovers`); a computer buyer must be a
conqueror (`mayBuy`); buyer at office level 3 (`minLevel` 2, « Le siège de la compagnie », 35 M$; level 5 until
2026-12-20); size reached; a buyout attempt left from the shareholders (`buysLeft(buyer)`, `pact.buys`, below; it
replaced « one successful buyout a year », `lastBuyout` is still written but no longer read); no reprieve running; no
other pending bid or claim on the target, and none of the buyer's own elsewhere (one deal at a time); no refusal from those shareholders in the last 90 days (`bidWait`, `bidWaitOf`);
**net cash** ≥ price + fee (+ embargo fine for a hub
buying an embargoed company, see [03](03-home-ports.md)), your investors' money counted for the price if they are here, and then a debt the day after under
your credit limit (« Calling the investors » above; `canTakeover(…, { sell })` = the ships you would sell on). `canTakeover` takes `{ offer }` (default +20 %) and
`{ feePaid }` (the vote of a bid, a sale accepted: the fee is already paid); `maxOffer` = the highest offer the net cash
pays, fee and fine included.
The target's home-port warehouse, if any, is closed first (stock sold at market, building sold, `closeDepot`): the money
follows its cash. A hub expelled to an embargoed country closes its own warehouse the same way (said on the confirmation).

- **Blacklist: buys nobody, bought = dismantled** (owner's pick 2026-12-20, below). A blacklisted company cannot buy or
  file a claim (`outOfTakeovers`), but it can be bought (same size rule, fee and vote; its public infamy holds its
  shareholders back like reputation) or broken, and then it is dismantled instead of absorbed (`dismantled`). It counts
  for "Sole master on board" like any rival.
- **Buyouts and "Sole master on board"** ([15](15-victories-honours.md)): since 2026-12-20 the victory is every rival
  bought, broken or bankrupt, at office level 3. The seas (2026-12-15 to 2026-12-19) are gone.
- **Attempts from the shareholders** (owner's idea 2026-12-20: « The right to try a buy out is earned during the share
  holder meeting… The board will give you either boat slots, or buying attempts for next year. Not both. »; the
  shareholders' pact, [12](12-finance-bank.md)): every offer (`makeBid`, won or lost) and every claim (`fileBreak`)
  uses one attempt (`pact.buys`). Attempts are the places of a promise the player changed into attempts (1 / 2 / 3 by tier, shared with
  ships since 2027-01-02), granted at the end-of-June meeting when it is kept (one less if short, none if broken), and stay until used (lost at the next meeting until 2026-12-24). A company without a pact has no limit
  (`buysLeft` = Infinity). A blocked try says why (`noBuysWhy`). Earned but the next promise not signed yet: the companies page
  says how many are waiting and where to sign (`grantedNext` in `sim/pact.js`). In the buyout window, the warning about a finance
  hub's fine follows the offer on the slider.
- **A refusal wears the shareholders down** (owner 2027-01-02: « either try to make one big buy by burning cash, or erode the shareholder's
  willingness to keep by sending multiple offers over time »; « every refused offer adds 10% »): each offer they turn down at the vote adds
  `odds.worn` (10 points) to that buyer's next offers to that company, for the whole game (`refuse` writes `company.swayed[target]`; `bid.worn` keeps the count on the
  offer). Nobody else's offers move. It counts under the sum before the clamp, so the first refusal of a very respected company can still leave 0 %: an offer
  at 0 % is allowed since then, as a first step. The fee, the attempt, the price in cash and the 90 days stay. An offer that falls (size or cash lost before the vote) and six months granted to the boss are
  not refusals. Computer buyers wear down players too: the victim's window says how many points its past offers give (rule 1).
- **The vote comes a week later** (owner's pick 2026-12-17, "could it take 7 days for them to actually gather and vote
  (so the player has to wait a bit)"). `makeBid(state, buyer, target, notes, { offer, sell })` books the fee and lays a
  pending bid with the offer, the fee and the odds frozen on it (`bid.offer`, `bid.fee`, `bid.odds`, rule 1); the news
  says when the shareholders vote. AI target: they meet and vote after 7 days (`voteDays`); human target: after 30 days
  (`bidDays`), so the player has time to answer. One waiting offer per buyer (`ownBid`). On the due day
  (`takeoverDaily(state, notes, ctx, rng)`) the offer must still hold (size, net cash for the price; the fee is already
  paid): if not, it falls, both sides get a note and the fee stays lost. Otherwise the shareholders vote with the frozen
  odds (`rng.chance(odds)`: accepted → `executeTakeover`; refused → `bidWait` 90 days, news). Every note of the verdict
  carries `vote = { yes, by, target, odds, offer, id }` so the screen can play the film. While it waits, a human buyer is
  warned the day its offer stops holding (`bid.risk`, note `bidRisk`: why, the vote date, the fee lost if nothing
  changes) and again the day it holds once more; the rival card (« Offre déposée : vote … le DATE, NN % ») and the
  important notifications (🚩, urgent while it does not hold; like every buyout line there since 2026-12-22, 🤝 is trust only) show the vote date and odds. The human target can accept
  now (« Vendre maintenant »: sale without vote), or ask for six months (`askReprieve`, once per bid, odds
  `clamp(0.3 + trust × 0.006 − 0.25 × previous reprieves, 0.05, 0.95)`). The first bid of a game plays the office
  scene (`hostile`: the rival's share certificate lands on the desk; ☰ → Scènes → Offre de rachat; `hostileSeen`).
- **The verdict film** (owner's pick 2026-12-17, "these are 2 good ones and should play alternately"; `ui/bigboard.js`,
  scene `vote`): for a human buyer or target, two films taken in turn (`nextVoteStyle`, the first one random). By a show of hands: the
  letter is read in the target's boardroom, hands rise, and a founder votes from his portrait. By balls: white or black balls. Then the
  target's head office, seen from the quay: accepted, it changes colour from the roof down and its flag is replaced; refused, the
  offer flies out of the window. The count follows the odds and the
  majority the verdict (`voteBallots`); colours and emblems are the two companies' own (`voteSceneOpts` in `ui/notes-rivals.js`).
  ☰ → Scènes → « Vote des actionnaires » (`pda-vote-scenes`). The credits play the balls film.
- Humans are warned twice (`takeoverDaily`, rule 1): once per rival when a rival at the takeover level that may buy reaches 80 % of
  the required size (`warnAt`, ×2.0; `sizeWarned`), then when it has the size and the cash (at most once a year per
  rival, `rewarnDays`, `riskWarned`: its cash crosses the line back and forth; never for a rival whose offer is already
  on the table); that second warning gives the odds of its best offer (+100 %). The Rivals
  tab shows the same in a pink box with the rival's gauge, and the important notifications keep a line (with the odds).
  How to escape: grow faster than the rival; a higher reputation holds the shareholders back; ask for six months when
  the offer lands.
- Execution: buyer pays price, takes target cash and debt, ships, orders, contracts, payments,
  receivables, shipper loyalties (best of both), ports served, lender track records; trust/virtue
  blend toward the target weighted by fleet value (50 %); public infamy inherited (weighted), never the target's secret file. Plots and bids
  involving the target end (`closeAffairs`: plots, bids, claims). Target eliminated (the buyer's `hon.eliminated`),
  `absorbed = { by, t, price, broken }` (`broken`: taken by a claim; `dismantled`: see below).
- Preview (`takeoverPreview`) shows resulting scores and infamy (warned if it would cross the
  blacklist line, the buyer's own secret file included).
- **Keep or sell the bought ships** (owner's pick 2026-12-08, with the large-fleet costs of
  [12](12-finance-bank.md): a bought fleet goes past twelve ships at once, and rule 2 says no selling chore). The
  offer window shows the target's ships, drawn, all kept (`shipShelf` in `ui/companyoffer.js`, « Tout garder » / « Tout
  vendre »; the claim's window too); a click greys one: it is taken by the broker the day the buyout goes through, voyage in progress included
  (`buyoutSale`: the usual `salePrice`, 95 % of its value, plus its trade cargo at cost; a cargo loan stays due, a
  contract in progress leaves with the ship without penalty). Ships that cannot be sold stay with the buyer
  (`buyoutLock`: dark job or discreet parcel on board, held by pirates, seized). « Après le rachat » says, live, the fleet,
  its large-fleet costs, the cash with the proceeds, the debts, trust and virtue (and infamy, when part of its own comes with it), today → after, and the pact's warning (`afterLine`, `buyoutFleet`). The choice travels with the
  move: `makeBid(…, { sell, ctx })` keeps it on the bid for a human target (`bid.sell`) and `executeTakeover` sells
  after the transfer (only if the shareholders accept); the buyer's note says how many were kept and sold. A computer buyer keeps everything and prunes
  by its own fleet rule ([16](16-ai.md)): measured, a buyer goes from 13 ships to 22 and back to 15 within two months.

🚩 page (`rankingTab` in `ui/rivals.js`; buyouts left the War room on the owner's ask 2026-12-21:
« buy out should be accessible in Domination on the ranking, but not in QG strategique »; the War room's « Classement ·
rachats » link comes here): the header and the race of every victory page ([15](15-victories-honours.md) « The victory pages »), with
your card first in rank, and each rival shown as **a company for sale** (`lotCard` in `ui/companylot.js`, owner's pick 2027-01-01), one frame in its
colour, top to bottom: its quay (`CompanyScene`: its home port, its head office, one building per office level, with its flag, and all its real ships, the largest
alongside, the others at anchor); a price tag on a string, the price at +20 % and at +100 % and nothing else (the shareholders' chances and the full rule,
`takeoverRuleTip`, on hover), or the price offered and the day of the vote; its name on a ribbon with its number of ships, which opens the detail on a click (« Entre vous »
(`betweenYou`, [16](16-ai.md)), war chest, debt against limit, image, pact); who runs it, its bar, three lamps (`lampsOf`: your size against its own, an attempt, the cash for
the smallest offer and its fee) and « Faire une offre ». What depends only on you is said once, on your card (`purse`: office level if too low, attempts or the first date one
can come, cash minus debts). Written on the frame, never hidden in the detail: why no offer is possible when the three lamps are green, another company's offer, a blacklisted
rival (« rachetée, elle est démantelée »), the embargo fine and the move, and the claim box (`breakBox`, `breakRuleTip`) as soon as a claim can be filed or runs. Bought, a company
keeps its quay with the buyer's flag on the mast and says how it went. When your company is on the blacklist, tags, lamps and buttons go.

**The offer window** (`offerWindow` in `ui/companyoffer.js`, 2027-01-01) is the same company, larger. The price tag slides along a rail from +20 % to +100 %, coloured by the
chance at each price; a price above your means stays in sight, struck out, with what you have. It starts on +50 % (the most you can pay if that is less, the first price they could
accept if +50 % gives 0 %). Offers already refused are one of the parts on the hover. The chance is in large type (its parts in points on hover, `partsTip`), and your flag climbs their mast with it. Then its ships
(above), « Après le rachat », and at the bottom what must hold until the vote, what is lost whatever they answer (fee and attempt) and the wait after a refusal, then the 10 points it adds. The button « Faire
l'offre · fee » works at 0 % too (2027-01-02). A blacklisted target shows what dismantling it would give today instead of its ships (`dismantleLine`). The offer must
still hold that day. A toast gives the vote date and odds; the verdict comes on that day (film, or toast with the next
possible offer after a refusal). The
victim's window (`bidDialog`) and the pink banner show the offer, the vote date and its odds. Reputation card
(`ui/reputation.js`): « Rachat : −N points » = the chance your reputation takes from a buyer.

AI (`aiTakeover`, same rule): once a month, a conqueror that can try picks its offer with `aiOffer`: the lowest offer
giving 50 % (`aiOdds`), else the highest it can pay with its 10 % margin if that gives at least 30 % (`aiOddsMin`), else
no try; it aims at the biggest such target. When no offer reaches 30 %, `aiInvest` may call the investors first (« Calling the investors »). The domination expert (`web/js/sim/brains/domination.js`) uses `aiOffer`
without the margin and weighs targets by net worth per dollar × odds.

AI (`aiTakeover`, monthly day 20): conquerors only. 60 % chance (`aiChance`) times the style's `takeover` (Old firm
and Scrapper ×0.8, Gambler and Shark ×1.5, at most 90 %; styles in [16](16-ai.md)); among the targets it can buy with
a 10 % net-cash margin (`aiReserve`), it takes the largest by net worth; skips a purchase whose inherited infamy would
blacklist it; a hub buys an embargoed company only as its last clean rival. Builders, virtuous and shadow AIs never buy.

Why this shape (lessons): with a price that multiplied with trust and had to be saved in cash, the price ran away while
the buyer saved, and nobody won domination (0 of 16); with slices, each buyout removed another path's only contender
and the shadow fleet needed special rules that made the other paths bounce. A size test moves with the same net worth
as the ranking, so growing is progress. The level-5 gate and one buyout a year kept the first eight years to the other
paths until 2026-12-20; since then the gate is level 3 and the attempts come from the shareholders, so a company that
wants to buy gives up some or all of the extra ships of its promise (owner: « A player that will take buying attempts will sacrifice
his growth »).

## The war chest: a company in trouble for sale (`sim/chest.js`, `CHEST`)

Sole Master's opportunity (owner's pick 2026-12-28; his condition: « how do we make this mechanic reserved for Sole Master? this could be
used by other players to protect themselves »). NOT balance-tested.

```
when   : once a year from the third year (from 2), on a day drawn between the 20th and the 320th (open), for 30 days (days), seen by all
value  : a tenth of what all companies are worth together (`tenth`, sim/trident/prizes.js)
price  : half of it (price 0.5), from net cash, no loan; the first who pays gets it
needs  : one buyout attempt (used up), office level 3 (TAKEOVER.minLevel), off the blacklist (`chestWhy`)
costs  : 10 virtue (BREAK.virtue)
result : no ship comes with it; broken up the same day, its whole value goes into your war chest (`company.warChest`)
```

- **What the chest does**: it pays the price and the fee of a takeover, or the price of a claim, before the cash does (`raidCash`,
  `payRaid`), and it counts in your size when you go after a rival (`sizeRatio`: `netWorth(buyer) + chestOf(buyer)`).
- **What it never does**: protect you. It is not in `netWorth`, so a rival who measures you, the ranking, the bank and the shareholders'
  promise do not see it; it does not pay an embargo fine. Bought or bankrupt, a company loses it.
- On screen: the sale at the top of the page of the medal 🚩 (`saleBox`, `ui/rivals.js`; « classement » opens on it), its window
  (`distressDialog`), a note the day it opens for whoever could buy (level and attempt), « Trésor de guerre » on the page's steel strip
  on your card, and in the detail of each rival (`chestLine`).
- Computer players (`aiWants`, `aiBuy`): a company that takes rivals over, between the 3rd and the 12th day (`aiWait`), with a tenth of the
  price in reserve (`aiReserve`) and an attempt left for its real takeover, or with its only attempt when no rival is within reach yet.

## Breaking a rival: the claim (`BREAK`, `canBreak`, `fileBreak`, `breakDaily`)

Owner's pick 2026-12-19/20 (« I want to revert to trying to build a player that will try to bankrupt or buy other
players »; option B « buy or break »; « Why taking everything without drawbacks? I want to remind you that sole master
was broken too before »; « 30 days for everyone »). The second door of "Sole master on board". Not balance-measured.

```
open    : the target's debt > its credit limit (overLimit; creditLimit in core.js: bank share of its fleet
          under its pact + trust, [12](12-finance-bank.md))
who     : only the company that spent the most against it over the last 12 months (spentAgainst, breakerOf:
          hon.attacks from honours.js onHostile = war room moves, poached crews and shippers, tip-offs), at office level 3
          (TAKEOVER.minLevel), with a buyout attempt left (buysLeft), may buy (mayBuy: not blacklisted; among
          computers, conquerors only), no other deal pending (bid or claim, either side)
price   : the lowest offer, net worth + 20 % (takeoverPrice at offerMin), paid from net cash on the due day, plus
          the embargo fine for a hub ([03](03-home-ports.md)); no vote, no fee
grace   : graceDays 30 days, for every target (owner: « 30 days for everyone »)
cost    : virtue −10 (BREAK.virtue, 'créance'), plus every cost of a buyout (large-fleet costs, pact limit,
          reputation blend, infamy inherited)
```

- **Filing** (`fileBreak(state, buyer, target, notes, { sell })`): nothing is paid that day; the claim
  (`state.breaks[]`: `{ id, by, target, t, until, status, price, sell }`) uses one attempt, goes to the news, and a human
  target gets a `breakClaim` note (toast, bell, auto-pause) with its debt, its limit, the date and how to escape (pay
  back, sell a ship). A human buyer picks which ships to keep in the claim window (`breakDialog`, the same ship list as a
  buyout).
- **Each day** (`breakDaily`, first in `takeoverDaily`): the claim falls (`lifted`) the day the target's debt is back
  under its limit; on the due day the target is handed over (`executeTakeover(…, { claim })`: same transfer as a
  buyout, `absorbed.broken`), or the claim falls (`failed`) if the buyer can no longer pay. The filer no longer needs to
  be the top spender once the claim is filed. Settled claims are cleared after 90 days.
- **Warnings** (rule 1, `ui/alerts.js` and the 🚩 page): a human whose debt passes `watch` 85 % of its limit while a
  rival that could act has spent against it gets a watch line naming that rival; over the limit, an urgent line; a
  claim on it, an urgent line with the date; its own claim, an info line (urgent if it no longer holds). Each rival card
  shows its debt against its limit and who spent the most against it (`breakBox`): in its detail, and on its frame once a claim is possible or filed.
- **AI** (`aiTakeover`): before any bid, a conqueror files a claim on the first rival it can break with its 10 % cash
  margin (`aiReserve`), skipping an embargoed one unless it is the last rival and a claim whose inherited infamy would
  blacklist it (not for a dismantled target, which passes no infamy). The expert brain files one when `canBreak` allows
  it ([16](16-ai.md)).

## Dismantling a blacklisted company (`DISMANTLE`, `dismantle`)

Owner's pick 2026-12-20 (« Now that it makes money, it should be able to be bought. However, when this happens you dont
absorb, you dismantle the company if it has infamy. Some ships can be sold, other become pirates. »). A blacklisted
company bought (vote) or broken (claim) is not absorbed:

- Its ships stamped by the embargo (`taintActive`) or carrying a dark job, a discreet parcel, or already held by pirates
  turn pirate (`piratePick`, removed `'pirates'`); seized ships stay with the authorities (`'saisi'`); every other ship
  is sold to the broker at the buyout sale price (`buyoutSale`), the money to the buyer. Its orders are cancelled, what
  was paid goes back to the buyer.
- The buyer pays the price and takes its cash, its debts, its payments and receivables; nothing joins the fleet, and
  none of its reputation or infamy rubs off (`takeoverPreview` counts its weight as 0).
- The pirates hunt the buyer (`startHunt`, `company.pirateHunt = { n, k, until, from }`): for `huntDays` 120 days, each
  pirate ship adds `huntPer` +10 % to the buyer's attack odds in pirate zones, up to `huntMax` ×2 (`piratesK` in
  `sim/perks.js`, shown in each voyage's piracy line and in the important notifications). A second dismantled company
  adds its ships and pushes the date back.
- Shown before the try (rule 1): the rival card's `dismantleLine` and the offer and claim windows give the ships sold
  and their price today, the ships that would turn pirate and the hunt.

## A computer leader's voice

When the other side is a computer leader ([16](16-ai.md)), it speaks to the player in the advisors' talking box
(`sim/leadersay.js`): at the first hit of the player's under-the-table « Frapper ses affaires » on it (once per move,
never per hit; it does not know who), when its own under-the-table move against the player leaks, when a customs tip
from the player catches its cargo, when either side makes a buyout offer on the other, and when either side files a
claim on the other (`claim`, `claimOn`, data/leaderlines.js; `claim` is loud, like `bid`). The old `parry` lines went
with the parry. Since 2026-12-29 it also speaks when it signs a war room move against the player (`leaderSigned`, « Forcer une
vente » and « Rouvrir un record » included), and it remembers these moments ([16](16-ai.md) « What they remember »).

## AI shady tools (`aiPlots`, monthly day 15)

Needs cash ≥ 2.5 M$. 4 % a month × the style's `attack` (`AI_POACH_CHANCE`): poach a shipper whose top partner is the
target (conqueror → cheapest prey at or below its level; others → the rival closest to a victory at ≥ 60 %, else the
richest if ≥ 80 % of its own worth). A virtuous company never poaches; it reports the dark cargo of a blacklisted rival
half way to a victory. Its war room moves: `aiWar`, above. The rival card shows each computer rival's style, so a
Shark's moves are no surprise.

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Takeovers, the size rule (owner's pick 2026-12-01, kept as built 2026-12-04 after two measured builds; the share
  slices before it were judged "too complicated and too central, you have to care about who buys who"; mechanics
  doc 14): one move, once the buyer's net worth (assets + image of the honours held, owner's pick 2026-12-09) is 2 times
  the target's (2.5 until 2026-12-24); from office level 3 (level 5 until 2026-12-20), with a buyout attempt earned at the shareholders' meeting
  (one successful buyout a year until 2026-12-20). Shareholders' vote (owner's design 2026-12-17, « we
  need to nerf the buying of competitors », « why would shareholders sell you if you just offer the value they hold? »,
  « high infamy is like almost impossible to buy out »): the buyer offers +20 to +100 % above net worth (paid from net
  cash = cash − debt − cargo loans, never borrowed, only on success), every try costs 3 % of the target's net worth
  (lost either way), the odds are shown before the try (+8 points per 10 % of offer, −0.3 per point of the target's
  reputation up to 85 and −2.3 per point above, its public infamy on the same scale (−1 per point until 2026-12-20), buyer's reputation −10 to +10, −0.5 per point of its public infamy,
  0 to 90 %), and after a refusal no new offer to those shareholders for 3 months; AIs use the same rule. The shareholders
  meet and vote a week after the offer (owner's pick 2026-12-17, « so the player has to wait a bit »: one waiting offer per
  buyer, it must still hold that day or it falls with its fee, a film for the human side, `ui/bigboard.js`). A human
  target gets a 30-day offer with the odds frozen, can ask for six months (odds from trust) or sell at once, and is
  warned when a rival reaches 80 % of the size, then when it can buy (with its best odds). The blacklist (2026-12-09 to 2026-12-19) took a company out of the
  takeover game both ways; since 2026-12-20 it buys nobody but can be bought or broken, and is dismantled (below). A
  bankruptcy counts for sole master too (its ruin is credited to the rival that spent the most attacking it within the year, at least `HONOURS.ruin` of
  its highest net worth that year). The gravedigger misdeed no longer counts ruins (owner's pick 2026-12-08, they almost
  never happened): it goes to the most money made to lose by campaigns (by « Frapper ses affaires » since 2026-12-20), at least `HONOURS.dealt` (50 M$). Among AIs only conquerors buy.
  Lessons: a price to save in cash while the target grows is never reached (0 of 16); a rule where every company
  buys removes the other paths' only contenders; a pariah priced like the others is the cheapest buy.
- The claim and the dismantle (owner's picks 2026-12-19/20, « buy or break »; his words in
  [15](15-victories-honours.md), owner's notes): a rival in debt beyond its credit limit can be broken by the company
  that spent the most against it in 12 months, at level 3, with an attempt from its shareholders; 30 days for everyone
  to recover; the lowest offer paid in cash, debts taken on, no vote or fee, −10 virtue, every other cost of a buyout. A
  blacklisted company bought or broken is dismantled: ships sold to the buyer, embargo-stamped ones turn pirate and hunt
  the buyer 120 days (+10 % attack odds per ship, up to ×2). Not measured.
- The war room (owner's picks 2026-12-20, replacing the campaigns of 2026-12-07): « give tools that players can use (and
  pay, but in different resources) to be able to prevent other players from getting too much ahead, or getting close to
  the victory »; « spend some resource that are either not the priority for you to get some measurable effect, and
  increase this effect by spending multiple resources »; complaints it answers: the AI spammed campaigns, parrying took
  informant clicks rather than investment, campaigns were « thorns on the side », some victory paths did not feel them.
  Option A picked; names « QG stratégique » in French, « War room » in English, never « toolbox » (« we need something
  obvious enough so the player understands it's the place where he can disrupt the other's game plan »). Pawning an
  honour: « I like the pawning mechanic, it gives value to it ». Record contest: « The count down should be suspended by
  contesting. If he really wants to tick back, he needs to perform the required action. You cannot have one record
  contested more than once »; proofs made harder after « 3 of his goods. I can do this year 1 », « Business done in 6
  ports. i hope you mean designated ports », « L'armada: it doesn't seem like a big hurdle ». The new record « Tout
  l'avenir à bord » gets a proof. Numbers approved with « Yes, build it » (the page's numbers section, all in the tables
  above). Not measured.
- **A star taken by a rival comes back after any two missions** (owner's pick 2026-12-26: « what is the 2 small tweaks you are proposing to
  make legend win a bit less, respect a bit less, and the other 2 more? », then « Rule 1 is ok. »). Until then the shadow had to climb the whole
  ladder again (three dark jobs, a favour, a parcel), while Respect answers a doubt in ten deliveries. The why, read in the 48 recorded games: [history](../balance/history.md).
  The second tweak (up to half the price of a buyout paid by selling the target's ships the same day) was not picked: a buyout is still paid in cash.
  Not measured.
- Computer players and the War room (owner's go 2026-12-23, on a proposal of 2026-12-20: « yes you can look into it again,
  and push your adjusted adjustment »). He had doubted the 60 % that drew their moves (« are you confident that the % rating
  is actually accurate enough? »), so what the target holds decides, not its %. Read on the eight leaders' games of
  2026-12-22 (`run-bundle-33b972a`): 109 of 415 moves were stopped by a defence, 95 of 144 doubts met no countdown (79 of
  them before the fifth deed), 12 of 20 contests hit a company with fewer than five records. Bars do not beat lawyers: 16
  of 20 buyout offers were refused and sole master won none. Dropped from the proposal: sparing a respect leader's
  shippers' loyalty and crews (respect already takes every first win). Not measured with the rules in.
- The War room's own room (owner's asks 2026-12-21): « QG strategique should get a bit more graphic love … it should be
  in the office menu, but it should animate the office image towards a specific room, where we can see the options on a
  big table. The POV should change »; the entry animation only « when getting into QG strategic from another office
  menu (not when opened directly) »; « buy out should be accessible in Domination on the ranking, but not in QG
  strategique. QG strategique should be reachable from Classement, and vice versa »; « the selected buttons should be
  colored rather than just being contoured »; « Ranking should show the portraits ». The leader's photo on the
  rival-ship film: « Photo pinned on the film » (picked over a speech line under the film). No rule or number changed.
  Second round the same day: « the big table idea is good, but not perpendicular from above »; « the sea chart is a
  good idea, but the game is already a map, so it feels like its the same »; « the green table feels like a casino,
  that contradicts the war room » → the angled room. « Could we have an airlock sound opening fo the animation? pick
  the second sound » (his file, credit kept). « The room looks good, we are almost there, how about a strategic table
  that is like a screen having a deep blue baground with a few displayed tactical represenstations (a bit military
  style)? » → the screen top; then « we need to switch the floor's color, and the menu selection's color as well (too
  close from the table color) » → warm floors per level, amber selection.
- The same room, finer (owner's asks 2026-12-24): « can you make it fancier? just a bit fancier […] Make a launch
  button similar to the others already here. Make the chairs and the wall and the floor just a bit fancier. Make the
  table cooler. Make new nice drawings for lawyers, press office, and security. Maybe an item showing this could go on
  the table? ». Three other rooms were refused first: no yellow for what is selected, no flags, nothing there only to
  look cool (« too many things on the screen that are actually not helpfull »), nobody sitting at the table (« Why do
  i have 3d models of people that i want to hit with an operation SITTING IN MY HQ? »), no writing again on the sheet
  what a button says, buttons that stay up (« a button sinking is perfectly normal when you press it »), defences one
  can read. Keep the dark room: it is what makes the table glow. Then, on the finer room in a tall window: « what's
  going on at the bottom of the table? what's this blue rectangle? […] draw more of the room at the top […] draw the
  other edge of the table, and we see under the table? » → near edge, our side, more wall; « Security: i dont
  understand what's drawn » (a cap on a radio) → a padlock, readable at once; « the launch button moves because of the
  text changes […] fix the window size to max so it stays at the lower right »; « Strenght of the move: should be 1x
  1,5x 2x in bold, and the kind in small »; then « the window goes over the edge of the table. (see the lawyer) can
  you move it back lower? also, no need to draw seats. we are standing here », « make the windows a bit closer to the
  thing in terms of perspective ».
- Move buttons (owner's picks 2026-12-21): the five move cards looked like « small class paper sheets » (red margin,
  blue ruled lines; « the tactical map can work with papers »); after cards and steel plates: « How about buttons? good
  old press buttons? », then « Ivory buttons, but pushing them is actually showing the color of the business, with
  interior light … (and trust is white) », « a bit more contrast on the white one », « you need a button sound », then his
  own file: a cassette recorder's stop key (« such a good one »).
- Pictures for the players (owner's ask 2026-12-22): « an art rework is also necessary for the icons of the players,
  especially since they have to be also a place holder for a portrait on the ranking tab ». Of a brass crest and a painted
  scene per emblem, he found the scenes « way cooler than the portraits », so the leaders and advisors were repainted in the
  same style, then again on 2026-12-24 as 1990s anime faces (rules in `docs/conventions.md`, « Portraits »). No rule or number changed.
- Mafia ties (owner's pick 2026-12-07, from the gangs' stars since 2026-12-10): on Frapper under the table, +5 % loss per
  star above ★1, all gangs together, up to +80 %.
- After the balance check of v0.103 (owner's pick 2026-12-24, « Build all five » on its card; page and numbers in
  `docs/balance/history.md`). Four of the five changes are this system's:
  - **An inquiry stops only a legend that needs the record.** It refines his pick of 2026-12-20 (« The count down should be
    suspended by contesting »): five record places free of any inquiry are enough for the countdown to run. Before, one
    inquiry stopped a company with seven records, and 11 of 12 expert games held five records without ever finishing.
  - **A contact falls only when it matters.** « Faire tomber un contact » needs ✮4 in all four countries, once per country,
    like a record contested from the fifth and only once. Before, it hit from the first ✮4: in a trial
    where the shadow player did better, rivals took a star 84 times in 12 games, nearly always before its four countries were
    ready.
  - **Infamy stops at 100 in the vote**, for the target and for the buyer. Infamy never goes down, and one shadow company
    stood near 940: about 2,000 points of odds against any offer, so it could never be bought and blocked « Seul maître à
    bord » for everybody.
  - **Twice the size is enough** to make an offer (2.5 times before), and the attempts wait ([12](12-finance-bank.md)).
  Tried together in 12 expert games: the sole master bought 6 rivals instead of 2, but still never won. That zero is
  the computer players', not the path's: two blind playtesters won it in nineteen months the same day
  (`docs/balance/history.md`), so it should not be made easier before goods trade is measured.
- A clean buyer and a blacklisted company (owner's pick 2026-12-25, « Your respect wears down its infamy » on a card of three;
  the others: infamy counted up to 85 only, for every buyer; or no change). In the sixty expert games of the same day
  (`docs/balance/history.md`) the Shadow was blacklisted in 47 of 48 tables, its vote then stood at 11 to 24 % at best, and none of the
  seven games where it was the last rival ended in « Seul maître à bord ». It follows his words of the same day: « let respect players to
  wheight more on the game (even players not focusing on respect victory) », « High reputation should help itself », and never a lighter
  Shadow. What was said before he picked: a Shadow gets easier to buy, his own included (in 4 of its 11 wins a sole master
  had been twice its size for seven months or more), and size stays a wall of its own (about twice only in 2 of the 7 games). The
  Shadow's answer: « Semer le doute » on the buyer lowers the reputation that cancels its infamy. Not measured in games.
- A doubt answered by deliveries (owner's pick 2026-12-25, « Go with A » on a card of three; the others: only a better Respect player, or
  only this rule). In the 48 expert games of the same day sixteen Respect companies started their six months and three finished: the
  first doubt fell within two weeks every time, and the trust took 4.4 months (middle) to climb back, a fortieth of the gap per
  delivery, so the next doubt came first. Same idea as his rule of 2026-12-20 for the Legend: the countdown is « suspended until he
  performs the required action ». The rivals' attack is unchanged; under the table, the virtue it takes comes back as before.
- Calling the investors (owner's ask and « Yes replace », 2027-01-01): « the current power of domination player is really not good (unless you tell me it
  does its job) There's a need for a tool to either inflate your value temporarily (to allow you to buy once every X time), or reinforce your likeliness
  to buy. » Read again in twenty recorded games of v0.109 (1,381 months of one rival seen by a company with an attempt in hand): size stopped it 907
  times, cash 441, the vote 18. An offer worth trying existed in 15 of them, 26 with the forced sale's thirty points, 116 with investors at half the
  worth. Then « could there be major drawbacks on shareholders meetings following those moves? »: what is left of the price goes on the debt and a broken
  June promise lowers the credit limit, hence two rules added before his yes: they refuse an offer above the limit, and the window shows the debt, the
  limit and the limit if June is missed. Their money never counts in a promise, and the board adds no punishment of its own. It bends « never on
  credit » for this one tool. Decided while building, not by him: they pay only what you lack, the offer starts with the ships to sell on, the computer
  calls them only for an offer made the same day.
- Three changes for Sole Master (owner 2027-01-02, after the 64 games of v0.117, where it won twice: « right now, Sole Master has no tool to outgrow anyone, and finish the
  game »). NOT balance-tested.
  - **The places of June are split** ([12](12-finance-bank.md)): « First thing we need to give : modular approach. »
  - **Investors grow with the level**: « This needs to scale over time. It should be less on the first years, and bigger and bigger for the later years. Probably should scale
    with the level. » 30 / 60 / 100 % of your worth at level 3 / 4 / 5; price, yearly limit and 90 days unchanged.
  - **Each refused offer adds 10 points**: « The takeover costs too much money to improve the success stat. I would actually rather build up a mechanic that will
    increase substancially your base success rate for each attempt. This way, you can either try to make one big buy by burning cash, or erode the shareholder's
    willingness to keep by sending multiple offers over time. » Twenty points were proposed; his answer: « Let's try to not make it too strong : every refused offer adds 10%.
    we'll adjust more if we see it having little effect ». Worked out on the 86 offers voted in those games, not played: the typical +50 % offer goes from 15 % to 25, 35 and 45 % after one, two and three refusals.
  - **Refused the same day** (« No. »): ships of a bought company left out of the shareholders' limit. Don't propose it again.
- Forcing a sale (v0.107 to v0.116, replaced by the investors; owner's idea and picks 2026-12-25): « We should be able as the sole master to buy a boat to another player at a very
  high price (like 5x). While the selling player only receives 50% of it (most of the money goes into the crew) this would
  impact reputation, as its a grey move. This force buying would allow to weaken the position of players, when sole master is
  struggling to win », then « The rival gets 50% of the value of the ship ». Checked on the seven expert games where only the
  Shadow was left: an average ship at 5 × cost 148 to 306 M$ and six of the seven could pay it, but taking a ship alone changed
  neither the size ratio enough nor the vote (about 14 % at +100 %). Hence the pick between A, the purchase also scares
  its shareholders (about 27 % after one ship, 40 % after two), and B, the ship alone: « Let's go with A. It sounds
  like it's a war room action. » This is the one buying move that sits in the War room and not on the 🚩 page (2026-12-21: « buy
  out should be accessible in Domination on the ranking, but not in QG strategique »). Decided while building, not by him: the
  fifth counts by value and per buyer, no six-month wait, no defence, the scare used up by one offer, when a computer keeps its ship.
- One tool per victory (owner, 2026-12-25 and 26): « I dont know if this button should be on the same line as the others. It's kind of a
  specific tool to help solemaster. Should we design one for each victory? »; « i think everyone should have a tool that costs
  resources to help. The relief convoy is kind of weird to. You cannot decide to aid if there's no one to help in the first place.
  Maybe a button to remove Mafia from a regular port? and then you send ships and goods there with the same mechanics? »; on the
  row, the places and the numbers: « yes it works », « for both ». Icons: the hat man behind a circle and a bar « like
  ghostbusters », « Keep gold for the color »; for the family « If you use a ring, use the wolf ring ». Before the numbers, 31 saved
  games that reached five deeds were read: a port counted as four aids of « Main tendue » would bring the fifth deed 6 months sooner in
  28 of them, as two in 10, as one in 3, so the whole port counts as one. Decided while building, not by him: the cargo sizes and
  goods, a lost cargo offered again, stolen goods on board still sold in a freed port, ties to the holder, the bar left on a won
  record, no contest or pawn on the two records at stake, and when the computer players use them. Not measured.
  The way there from the victory pages (owner, 2026-12-27): « why do every victory path have a button for their war room action, while sole
  master has the QG as a button? », then « It's either the war room button for everyone, or the attack button indeed. but this would need to
  have the war room design »: the tool's push button on all four pages.
- Tools that shorten the road (owner, 2026-12-27 18:10 UTC: « the idea is to try to see if we can develop tools that help shorten the road, by
  giving opportunities to the players. at the same time, the ones that are winning too fast need to be given more things to do »; every rule
  and number approved by card 2026-12-28 02:13 UTC, « Build everything as written »): the war chest is Sole Master's (« sole master only.
  elegant. i like it. »), so it must never protect its owner; « Libérer un port » became « Appeler la marine ». The other parts: pirates against
  the navy in [10](10-world-events.md) and [11](11-grey-black-trade.md), what Respect's six months ask and Legend's stunts in
  [15](15-victories-honours.md).
- The page to buy companies (owner, 2026-12-31): « The other table still has a look that doesn't give me the impression we are buying companies here. Its a list of players
  with text. » Two drawings with fewer or more words had been turned down before (« you ask me to choose between 2 walls of text »): what was missing was the thing you buy. His
  corrections, 2027-01-01: on the price tag « there's too much text on it », « a vertical price tag? »; then the tag in the picture and the ribbon under it: « There's a need for a bigger separation
  between players with this displaying though. it's not that obvious which captain is groupped with which image » (hence one frame per company). The chart: « Could we make the networth
  graph better? »; the two limits were dashes at first (« the dashes are lacking clarity »), then a sea and a storm front: « make it dark grey with ligthining », « a lighter version of
  the storm (maybe just 3 or 2 layers with the line included? The ligthining effect works ». Then: « we need to rework the following screen as well. the one where you have to make your
  takover try ». No rule and no number changed.
