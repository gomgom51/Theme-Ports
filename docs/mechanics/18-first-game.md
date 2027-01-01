# 18 · The first game, the letters and the short summaries

Files: `ui/firstgame.js` (what is open, what Petruța advises), `ui/guide.js` (the moments, their words), `ui/calm.js` (the
one cream card at the top left), `sim/letter.js`, `sim/periods.js`, `ui/letter.js` and `ui/recap.js` (the letters and the short
summaries), `ui/payment.js` (trust on the
collection window), `ui/lookcard.js` (the look of the game), `ui/panel-broker.js` (`firstShips`), `ui/advisors.js` (the victory choice). Mock-up picked by the owner on
2026-12-22 (« Build all eight moments »): https://claude.ai/artifact/NvpmMMaQc9LxLuVs34MngE

**Why.** The owner, 2026-12-22: « the main feedback i get from new players is : too many informations in front of me, and
too little help to understand what matters. As an example, i have a friend that did 5 games that still didnt even bother
to understand respect mechanics. » On v0.061 a new player saw 23 numbers before owning a ship, about 100 on the first
delivery day, and only 6 of 585 contracts asked for more trust than they had.

## Who gets it

The new-game screen asks « Est-ce votre première partie ? » at the top of its card. « Oui » creates `state.guide`
(`newGuide`: `v`, `on`, `done`, `open`, `t0`, saved with the game); « Non, montrez-moi tout » leaves it null and the whole
screen is there from day one. ☰ → Partie → « Première partie guidée » switches at any time (`toggleGuide`). A game saved
during the old tour (`v` 1, bubbles, until 2026-12-22) goes on with the full screen (`adoptGuide`). Several human players:
the moments follow the company at the helm.

## The screen opens step by step (`GATES`, `stepGates`)

`body.first` hides, `body.o-<gate>` shows (`web/css/style.css`, « Première partie »). An open gate stays open.

| Gate | Opens | Shows |
|---|---|---|
| `fleet` | first ship | Fleet |
| `trust` | first delivery | the trust bar in the top bar, alone and full-coloured (its column alone in the hover card) |
| `port` | first delivery, or no contract here for the ship | the ship sheet's tabs: Contracts, Shipyard, Set sail, Ship (selling included) |
| `alerts` | first delivery, or an urgent alert at once | the bell |
| `virtue` | second month, or the first day it is at stake (the embargo window opens it) | the virtue bar, the reputation star at the end of the shorter bar, the sentence |
| `office` | second month, a debt or a negative balance | the office |
| `crew` | the first crew point earned, or fourth month | the ship's Crew tab (a crew scene asks for a skill: the tab must be there) |
| `rivals` | second ship, or fourth month | the ranking |
| `trade` | the first delivery after `rivals`, or 30 days; the delivery after that one when it already opened `crew` | markets, trading, equipment, Fleet → Earnings and resale |
| `opps` | an opportunity one of the ships can reach, once `trade` is open and its card read (or 30 days) | the opportunities column, only the cards within reach |
| `world` | third month | news in the top bar, ports |
| `order` | the first day the order of the seas leaves Équilibre, once `trade` is open; at the latest the last card | the order of the seas card (« Moral compass ») |
| `pact` | third ship, or 1 June (the shareholders meet at the end of June), or a later year; a link that leads there | Office → Shareholders |
| `war` | a rival past 75 % of a victory, a move against you, or a link that leads there | Office → War room |
| `victory` | the « Choisir mon but » button of the first monthly letter; put off, or without letters: the second month without letters, else the third | the choice of a victory, the chosen medal, the advisor's button |

`guide.at[key]` keeps the day a gate opened and how many deliveries were made (« one thing at a time »). A guided game saved before
v0.101 has no `at`: its gates count from the day it is loaded, and `trade` already open keeps the ranking and the opportunities open.
The last card comes `END_DAYS` after the start (196 days: mid-July, after the June shareholders' meeting; `guideOver`), once a victory is chosen. The day it
shows, everything opens for good (`openAll`, `guide.open.all`): any gate still shut, the four victory medals and the Moral compass, even in Équilibre. « Terminer » ends the guided game.

**Never hidden (rule 1 and the owner's picks):** an urgent alert, a loss, a fine, dubious offers, the informant and Mafia
banners, pirates on the map. Only announcements of deals wait for their corner to open (`QUIET`, `quietNote`): tenders,
bargain lots, auctions, yard deals, golden deals taken, emergency aid, an activity that closes (pirates around a port are always said), special jobs, the order's stages; new goods, the tech show.
The order of the seas card (« Moral compass » on screen; owner's pick 2026-12-22) waits as long as it stays in Équilibre, where it changes nothing (`body.no-order`), and at the
latest until the last card. The day it opens it appears whole for a few seconds, then folds into its small line.
After the choice only its medal (and a rival's that gets close) stays on the control panel, until the last card too (`body[data-medal]`). A button or a medal that has not come yet leaves a screwed plate of steel in its place (`panel` in `ui/railart.js`).

## The moments (`STEPS` in `ui/guide.js`)

One card at a time, never over a window, a film, the advisor's box or the letter. A card that asks for an action stays
until it is done and rings its button in gold (`.guide-target`, stable markers `data-guide="buy|accept|dest|sail|collect"`,
`data-tab`, `data-panel`); a card that only explains has « Compris » and the next one waits `GAP` (3 game days).

Petruța talks on her cards as in the advisor's box (owner, 2026-12-24: « i dont see petruta talking during the first experience » ;
until v0.103 the cards had a still portrait): the words write themselves, her mouth follows, with the telegraph
([15](15-victories-honours.md)); `cardSays` in `ui/advisors.js`. The buttons work at once, a click on the card writes the rest, the
card has its final size from the start. A card that comes back after a window, or where only a figure or a date changed, is not said
again. Animations off: still portrait, whole text.

`navire` (first ship) → `remise` (the first ship's repair) → `contrat` → `temps` (▶) → `mer` → payment window → `porte` (a contract
closed by trust, on its card) → `ordres` (second orders) → `escale` (condition under `WORN` 75 while idle) → `alertes` → first letter and
the choice of a goal → `vertu` (a week after the advisor last spoke, so it does not come on top of « how you win »; it names « La plus respectée » only with Grace, 2026-12-28) → `second` (a second ship, once a goal is picked and the cash allows 1.3 × the cheapest one) → `rivaux` →
`commerce` → `affaires` (opportunities) → `monde` → `fin`. `repartir` comes back if the last ship is lost.

**The look of the game** (`ui/lookcard.js`, owner's pick 2026-12-24 « First ship at sea »): the first time a ship of the player is at sea, time
runs and nothing else has asked for the player for 3 seconds (`QUIET`), a card « Pendant la traversée » shows the five ready-made looks. A click tries
one at once; « Garder cet aspect » closes the card and says where to change it later, « Plus de choix » opens the panel (`ui/looks.js`, [01](01-architecture.md)).
Once per device (`pda-looks-told`), guided game or not, a game already running too; a player who opens the panel alone never sees it. It
steps aside for a window, a film, the letter, a panel or a ship that arrives, and comes back at the next quiet moment. The guide's own cards wait while it is there.

- **First ship** (`adviseShips`, `firstShips`): three used ships, the cheapest once repaired first, waiting in the home port,
  insurable, no survey due; « Voir les N navires à vendre » opens the full broker. The reason of the advice sits under its ribbon
  (`.adv-why`), never among the three reasons, and a ship that waits in another port says so on its card.
  Every ship card, here and in the full list, says what is left after buying, cash or loan (`purchase`, 2026-12-28).
- **Repairs** (`yardWork`, `repairButtons`): a repair is only advised where the yard of that port can do it, with one button
  (« Réparer · X ») when it takes less than `REPAIR_SHARE` (60 %) of the cash, else the button opens the Chantier tab. In a port
  whose yard can't, the card names the nearest one that can and how far it is (`nearestYard` in `ui/panel-ship-yard.js`).
- **First two contracts** (`adviseContract`): one card carries « Le conseil de Petruța » and comes first. No embargo, no
  charity, no special job, a shipper under 2 % bankruptcy risk, at least a day to spare; among those, first the ones with two spare days
  and no known foul play (`foulPlay`), as long as they bring at least half as much a day as the best (`CALM_SHARE`), then the best profit per day;
  never a shipper who will go bankrupt on it, and no card at all when what is left brings less than a quarter of the best ordinary contract (`WORTH_SHARE`; fixed
  2026-12-29: the ring was on $2,982 in 23 days beside $82k in 4). The map's green tag is on the same contract (`mapOffers`).
- **Never a bad contract under the ring** (`GOOD` in `ui/guide.js`): a card that warns (embargo, late, a loss: class `wary`) is not
  ringed. A good one out of fuel range at this speed: « Trop vite pour aller si loin », the ring on its « Ralentir à N nœuds »
  button. None at all: « Rien de bon ici », with two ways out, approach shippers or sail empty to a port nearby.
- **First payment on time:** in a guided game, a contract signed before the first delivery is paid without a trick
  (`foulPlay` returns null). The shippers' odds shown on the cards do not change; from the second one on, everything applies.
- **Payment window, everyone:** the trust gained or lost by this delivery (`payment.trust`, recorded at delivery in
  `sim/game.js`), with a sentence for the first three deliveries of a first game.
- **Victory:** « Que voulez-vous devenir ? » after the first month (`goalAdvice` in `ui/letter.js`), five plain sentences
  (`pathPlain`), then the advisor's own road. The payment window of the first delivery already names the
  victory it leads to. Until then
  only Petruța's current step, her monthly tip and what to do when the cash goes below zero are said (`early` in `sim/advisors.js`), never her other moments.

## The monthly letter (everyone)

The owner, 2026-12-22: « your approach on how to summerize what happened on the first month. Just focusing on the important
parts. really good. we need more of that in the game. »

On the first of the month `monthly` (`sim/game.js`) pushes one note `month` per human company with `letter` = `closeLetter`:
the month's result, then the `LETTER.rows` (2) facts that weighed most, and nothing else. It replaces four messages (the two
scores' summary `standing`, the `tax` toast, the `trustReport` toast, the advisor's monthly-tip box). A month with no
delivery, no result and no fact sends nothing.

| Fact | Said when | Weight |
|---|---|---|
| trust, virtue | moved by `LETTER.standing` (1 point) or more, with its main cause; in the quarterly letter, virtue also in dollars of freight (`vPay`, [13](13-reputation.md)) | points moved, × 1.5 when falling |
| a cost | `LETTER.cost` (12 %) of the month's income or more and `LETTER.costUsual` (1.6 ×) its average; fines, damage and buyouts always | 2 to 12 |
| goods still to sell (« Marchandises encore à vendre, comptées au prix payé ») | the stock grew by `LETTER.stock` (25 %) of the income or of the result, 100 k$ at least; the result already counts them ([12](12-finance-bank.md), « Books ») | 11 |
| payments to collect | over `LETTER.unpaid` (10 %) of the month's income | 6 |
| an invoice a shipper pays later (`owed`), with its date | the same share; arbitration under way does not count | 6, or 12 (first line) when the month is a loss |
| rank | changed since `LETTER.days` (28) days ago | 3 per place |
| tax | taken this month | 2 |

`ui/letter.js` shows it at the top left with the advisor's face, the monthly tip (said aloud by `cardSays`; the letter stays that much longer) and « Montrez-moi »; the first line's hover
lists the accounts, « Tous les comptes » opens the office (the very first letter has no tip, « Choisir mon but » and « Plus tard » instead), « Le rapport du trimestre » the quarterly report in January,
April, July and October. Time keeps running and it closes by itself after `SHOWN_MS` (14 s, the mouse keeps it); the first
letter of a first game waits and pauses. Several humans: each reads theirs at the helm. ☰ → Partie → « Lettres et résumés »
turns the letters and « Where you left off » off (`state.settings.noLetter`).

With Viktor, a letter that says « La vertu monte » (month or quarter) carries a word of his under the rows, before the tip (`viktorWord` in `sim/letter.js`, `virtue1` to `virtue3` in
`data/advisorlines.js`; owner 2027-01-01: he « understands that some compromises are necessary early game, but doesn't like it »). Each once per game, in order, then nothing; the second
one excuses an early game and is skipped after `LETTER.early` (2) years; nothing once you are on the blacklist. A tip or a word written by an advisor you have since replaced is left out.

## The quarter, the year and the other summaries

The owner, 2026-12-22: « A quaterly maybe? », then his pick « Add all five » on the samples
(https://claude.ai/artifact/MRDr6XB8LQEsFx1nZjhGTU). One letter a month, never two: on 1 April, 1 July and 1 October the letter
covers the quarter, on 1 January the year (`spanDue` in `sim/periods.js`), the other months stay as above.

| Summary | Where | What it says |
|---|---|---|
| Quarter | the letter, 24 s (`LONG_MS`) | result, deliveries, against the quarter before; after a loss, the invoice still to come; best ship and its goods; the big cost; trust; virtue; the victory aimed at (rank for « Le plus riche »), once an advisor is picked |
| Year | the letter | result against the year before; best ship; the big cost; the place in the ranking; the ship that lost money (over 50 k$, owned 120 days), with its inspection when due within `LETTER.survey` days (once per game, `loser`; the monthly tip it replaces is then said in the advisor's box). « Toute l'année » opens the results by year |
| « Là où vous en étiez » | the same card, when a save is loaded (`leftOff` in `ui/letter.js`) | ships waiting for orders, payments to collect, urgent alerts, the advisor's current step. Not in a guided first game (Petruța speaks). Goes away with any panel opened, or 14 s after time restarts. The opportunities are folded while it is there (`ui/opps.js`) |
| A ship's year | top of its Navire tab (`shipRecap`) | what it earned after every cost, trips, laden miles; what held it back (days out of action, repairs and damage, empty miles, or days without orders); its serious defects with the logbook one click away |
| The month in words | top of Office → Money (`monthRecap`) | the `LETTER.office` (3) facts of the last month, best ship included (`company.lastLetter`) |

- **How a period is counted.** The books only know this month, last month and the total. `company.marks` keeps the totals on the
  1st of the month (`m`), of the quarter (`q`) and of the year (`y`): books (unsold goods included, `bookNow`), deliveries and one
  short record per ship; a period is today minus its mark (`periodOf`). `p` keeps last year's ship records, so a ship's logbook
  still says something in January (`PERIOD.young`). Humans only; about 3 kB in a save.
- **A save from before** gets its marks on its first 1st of the month: it keeps monthly letters until a mark is old enough
  (`PERIOD.quarter` 80 days, `PERIOD.year` 330).
- **The big cost** is the largest of the costs the letters talk about (repairs, fines and damage, interest, large fleet,
  shareholders, ports, warehouse, buyouts), from `LETTER.spanCost` (5 %) of what came in and went out. Fuel, crews, upkeep and taxes
  follow the voyages and stay on hover: the line never claims to be the biggest cost of all.
- **A ship's result** counts the goods on board at the price paid. A ship taken over with a rival company waits for the next
  mark: its record started with another owner.
- **Virtue's cause** in the quarter is the heaviest one going the same way as the change (`vWhy` in `state.trustReport`).

## Owner's design notes

- 2026-12-22, after the blind first-hour playtest of v0.100 (report: https://claude.ai/artifact/RRL8uDK4jb3izWm4VLZN8B), his pick « All eight,
  plus the small ones »: the goal is chosen after the first month (it was mid-July, and the tester only understood by chance, in March, how
  one wins); the first payment always comes on time; the second ship opens one thing at a time; the guide never rings a losing contract;
  repairs advised only where there is a yard; trading keeps the money for the voyage ([06](06-trade-tenders-finance.md)); embargo and
  pirates told before paying; the first-ship card says where the ship waits. None of it is balance-tested.
- 2026-12-30, on the last card (« Tout l'écran est ouvert. Votre conseiller vous dira la suite… »): « she IS my advisor? and the other victory conditions
  are not being displayed, nor the moral compass ». His pick, « When she says the screen is open »: the four medals and the compass appear with that card, and the
  advisor says « Je ». It replaces the medal alone until the end of the first year and the compass hidden until it first leaves Équilibre.

## Rule for tiles and summaries

See « Clear tiles and short summaries » in [conventions](../conventions.md).
