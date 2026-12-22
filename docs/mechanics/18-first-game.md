# 18 · The first game, the letters and the short summaries

Files: `ui/firstgame.js` (what is open, what Petruța advises), `ui/guide.js` (the moments, their words), `ui/calm.js` (the
one cream card at the top left), `sim/letter.js`, `sim/periods.js`, `ui/letter.js` and `ui/recap.js` (the letters and the short
summaries), `ui/payment.js` (trust on the
collection window), `ui/panels.js` (`firstShips`), `ui/advisors.js` (the victory choice). Mock-up picked by the owner on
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
| `trust` | first delivery | the trust score in the top bar |
| `port` | first delivery, or no contract here for the ship | the ship sheet's tabs: Contracts, Shipyard, Set sail, Ship (selling included) |
| `alerts` | first delivery, or an urgent alert at once | the bell |
| `virtue` | second month, or the first day it is at stake (the embargo window opens it) | the virtue score |
| `office` | second month, a debt or a negative balance | the office |
| `trade` | second ship, or fourth month | markets, opportunities, rivals' ranking, trading, equipment, Fleet → Earnings and resale |
| `crew` | with `trade`, or the first crew point earned | the ship's Crew tab (a crew scene asks for a skill: the tab must be there) |
| `world` | third month | news, ports |
| `order` | the first day the order of the seas leaves Équilibre, once `trade` is open | the order of the seas card |
| `pact` | third ship, or 1 June (the shareholders meet at the end of June), or a later year; a link that leads there | Office → Shareholders |
| `war` | a rival past 75 % of a victory, a move against you, or a link that leads there | Office → War room |
| `victory` | `VICTORY_DAYS` (196 days: mid-July, after the June shareholders' meeting) | the choice of a victory, the medals |

**Never hidden (rule 1 and the owner's picks):** an urgent alert, a loss, a fine, dubious offers, the informant and Mafia
banners, pirates on the map. Only announcements of deals wait for their corner to open (`QUIET`, `quietNote`): tenders,
bargain lots, auctions, yard deals, golden deals taken, emergency aid, an activity that closes (pirates around a port are always said), special jobs, the order's stages; new goods, the tech show.
The order of the seas card (owner's pick 2026-12-22) waits even after the guided game is over: in Équilibre it changes nothing, and it
first left it between years 1.2 and 5.3 in the stored games (`gaugeWaits`, `body.no-order`; « Tout montrer » shows it).
After the choice only its medal (and a rival's that gets close) stays on the rail until the end of the first year.

## The moments (`STEPS` in `ui/guide.js`)

One card at a time, never over a window, a film, the advisor's box or the letter. A card that asks for an action stays
until it is done and rings its button in gold (`.guide-target`, stable markers `data-guide="buy|accept|dest|sail|collect"`,
`data-tab`, `data-panel`); a card that only explains has « Compris » and the next one waits `GAP` (3 game days).

`navire` (first ship) → `contrat` → `temps` (▶) → `mer` → payment window → `porte` (a contract closed by trust, on its card)
→ `ordres` (second orders) → `escale` (condition under 75 while idle) → `alertes` → monthly letter → `vertu` → `commerce` →
`monde` → victory window → `fin`. `repartir` comes back if the last ship is lost.

- **First ship** (`adviseShips`, `firstShips`): three used ships, the cheapest once repaired first, waiting in the home port,
  insurable, no survey due; « Voir les N navires à vendre » opens the full broker.
- **First two contracts** (`adviseContract`): one card carries « Le conseil de Petruța » and comes first. No embargo, no
  charity, no special job, a shipper under 2 % bankruptcy risk, at least a day to spare; among those, first the ones with two spare days
  and no known foul play (`foulPlay`), then the best profit per day.
- **Payment window, everyone:** the trust gained or lost by this delivery (`payment.trust`, recorded at delivery in
  `sim/game.js`), with a sentence for the first three deliveries of a first game.
- **Victory:** « Que voulez-vous devenir ? », five plain sentences (`pathPlain`), then the advisor's own road. Until then
  only Petruța's current step and her monthly tip are said (`early` in `sim/advisors.js`), never her other moments.

## The monthly letter (everyone)

The owner, 2026-12-22: « your approach on how to summerize what happened on the first month. Just focusing on the important
parts. really good. we need more of that in the game. »

On the first of the month `monthly` (`sim/game.js`) pushes one note `month` per human company with `letter` = `closeLetter`:
the month's result, then the `LETTER.rows` (2) facts that weighed most, and nothing else. It replaces four messages (the two
scores' summary `standing`, the `tax` toast, the `trustReport` toast, the advisor's monthly-tip box). A month with no
delivery, no result and no fact sends nothing.

| Fact | Said when | Weight |
|---|---|---|
| trust, virtue | moved by `LETTER.standing` (1 point) or more, with its main cause | points moved, × 1.5 when falling |
| a cost | `LETTER.cost` (12 %) of the month's income or more and `LETTER.costUsual` (1.6 ×) its average; fines, damage and buyouts always | 2 to 12 |
| goods bought and not sold yet, or an older stock sold | the change is `LETTER.stock` (25 %) of the income or of the result, 100 k$ at least | 11 |
| payments to collect | over 10 % of the month's income | 6 |
| rank | changed since `LETTER.days` (28) days ago | 3 per place |
| tax | taken this month | 2 |

`ui/letter.js` shows it at the top left with the advisor's face, the monthly tip and « Montrez-moi »; the first line's hover
lists the accounts, « Tous les comptes » opens the office, « Le rapport du trimestre » the quarterly report in January,
April, July and October. Time keeps running and it closes by itself after `SHOWN_MS` (14 s, the mouse keeps it); the first
letter of a first game waits and pauses. Several humans: each reads theirs at the helm. ☰ → Partie → « Lettres et résumés »
turns the letters and « Where you left off » off (`state.settings.noLetter`).

## The quarter, the year and the other summaries

The owner, 2026-12-22: « A quaterly maybe? », then his pick « Add all five » on the samples
(https://claude.ai/artifact/MRDr6XB8LQEsFx1nZjhGTU). One letter a month, never two: on 1 April, 1 July and 1 October the letter
covers the quarter, on 1 January the year (`spanDue` in `sim/periods.js`), the other months stay as above.

| Summary | Where | What it says |
|---|---|---|
| Quarter | the letter, 24 s (`LONG_MS`) | result, deliveries, against the quarter before; best ship and its goods; the big cost; trust; virtue; the victory aimed at (rank for « Le plus riche »), once an advisor is picked |
| Year | the letter | result against the year before; best ship; the big cost; the place in the ranking; the ship that lost money (over 50 k$, owned 120 days), with its inspection when due within `LETTER.survey` days. « Toute l'année » opens the results by year |
| « Là où vous en étiez » | the same card, when a save is loaded (`leftOff` in `ui/letter.js`) | ships waiting for orders, payments to collect, urgent alerts, the advisor's current step. Not in a guided first game (Petruța speaks). Goes away with any panel opened, or 14 s after time restarts |
| A ship's year | top of its Navire tab (`shipRecap`) | what it earned after every cost, trips, laden miles; what held it back (days out of action, repairs and damage, empty miles, or days without orders); its serious defects with the logbook one click away |
| The month in words | top of Office → Money (`monthRecap`) | the `LETTER.office` (3) facts of the last month, best ship included (`company.lastLetter`) |

- **How a period is counted.** The books only know this month, last month and the total. `company.marks` keeps the totals on the
  1st of the month (`m`), of the quarter (`q`) and of the year (`y`): books, deliveries, unsold goods at the price paid and one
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

## Rule for tiles and summaries

See « Clear tiles and short summaries » in [conventions](../conventions.md).
