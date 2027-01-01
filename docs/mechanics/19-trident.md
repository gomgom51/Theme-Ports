# The Seven Seas Trident (« Le Trident des Sept Mers »)

Every summer an advisor sets one game for **every** company, computer companies included. The winner takes the host's trident and
prize on the night of 15 September. Ignoring it costs nothing. Built in December 2026 (the event and six games in v0.108, thirteen more games
for v0.109). Looked at in twenty full games of computer players on v0.109 ([results](../balance/history.md), last entry), **not balanced yet**.

Code: `data/trident.js` (dates, hosts, games, every number: `TRIDENT`), `sim/trident.js` (the year), `sim/trident/*.js` (one file per
game, the prizes, what a company does, the computer companies), `ui/challenge.js` (windows, cards, the evening), `ui/summergames.js` and
`ui/summersea.js` (what each of the thirteen later games shows: `SUMMER`), `ui/summerkit.js` (their shared pieces: a ship's card, headings,
boxes), `ui/summerstage.js` and `ui/tridentrace.js` (the top of the window: who is where, and its drawing), `ui/summerrank.js` (how a score is
written, the ranking in rows of the evening card and the special edition), `ui/challengefilm.js`
(the full-screen stage), `ui/specialedition.js` and `data/tridentpress.js` (the newspaper), `ui/trident*.js` (the films).

## The year

| When | What happens | Code |
|---|---|---|
| 1 June | The host sets the game: film, then the challenge window. First year: the host is drawn at random; later years: the host named in September. A game comes back only once all of them have been played | `open` |
| before 10 June | *The sealed promise* only: seal your figure | `promise.until` |
| before 1 July | Every game with a ship to enter (`TRIDENT_GAMES[game].ships`: one, or two for the whales and the briefcase), Max's cargo, and *The makeover*: choose or buy your ship | `signBy`, `sim/trident/enter.js` |
| 1 June to 31 August | Live ranking (`tridentRows`), except the promises, sealed until the end | `rows` of each game |
| 31 August, evening | Ranking frozen (`now.rows`), winner named, special edition of the newspaper (earlier for *The missing crate*: the day it is found) | `close`, `tell` |
| 15 September | The night of the Trident: the winner lifts the trident, chooses the prize, and the lanterns name next year's host. Only next year's **prize** is told; the game stays secret until June | `gala` |

- A host has three games (Augustin four) and draws one that has not been played yet and can be played (`fits`: enough companies for the
  partners, enough ships for the painting, two towns that qualify…). Never the same host two years running (`drawHost`). Draws use `rand01(state.seed, 'trident', year, …)`: `state.rng` is not consumed.
- Fewer than two companies left: no challenge that year.
- Loading an older save: `state.trident` is created empty (`sim/migrations.js`); the first challenge opens on the next 1 June.
- A prize left unchosen, or a crate left undecided, can still be settled from the important notifications until the next 1 June; it is
  then settled for you (`settlePending`: what a computer company would choose; the crate goes back to Viktor).

`state.trident = { next, now, last, wins, done, ships, summer, mark, built, known, far, boxes }`: `next` the host named in September (and Leo's ship),
`now` this summer's challenge (`{ year, host, game, t0, end, gala, closed, rows, won, profit, ship, data }`), `last` the last evening
(prizes given, `pending` choices, `crate`, `brag`: what the winning leader says), `wins` every victory `{ year, host, game, cid }`, `done` games already used, `ships` Leo's
past ships, `summer` each company's profit last summer, `mark` its books on 1 June, `built` the ports a summer enlarged, `known`, `far` and
`boxes`: « A passing host » below. `now.data` belongs to the game; `last.boat` is the sailing ship the race's winner keeps.

A game is one object: `open` (its `now.data`), `rows` (the ranking, best first: `{ cid, v, t, ok }`), and what it needs among `fits`,
`arrived`, `unload`, `late`, `passed` (a point at sea), `hour`, `daily`, `last` (the last evening, before the ranking freezes), `close`, `build`. What `arrived`, `daily` and
the others return can carry `news`: the sentence for the newspaper, never `true` (checked by `tests/qa-bugs.test.mjs`).
Ships carry `errand` (`{ k: 'keep' | 'search' | 'piece' | 'sell', port }`, chosen with the destination, dropped if the destination changes; `keep`: deliver there without planting a flag) and `gift` (the
host who gave the ship). A company carries `harbours` (the ports won from Petruța), `favour` (Viktor's friend) and `mandate` (Grace's word: the council's year).

On screen the Trident's sign is 🔱, drawn in the game's icon font (`trident` in `tools/icons/more.mjs`).

## The six games

| Game (host) | How to win | Limits | File |
|---|---|---|---|
| **Ninety days around the world** (Leo) | One ship per company; each new **country** where it unloads counts for one | Cargo of at least a quarter of the hold (`load` 0.25). Changing ship before 1 July restarts the count | `ninety.js` |
| **Ten flags** (Petruța) | Every delivery plants a flag; most flags standing on 31 August | Ten flags for the summer (`flags`): untick the box at departure to save one; a rival who plants there takes yours down, and it is lost; at least a quarter of the hold | `ten.js` |
| **The empty granary** (Grace) | Buy grain and sell it in three ports of one continent (Africa, Asia or the Americas); most tonnes wins | They pay a fixed price that covers the grain and the trip, nothing more. Only grain the company bought counts; a contract's grain belongs to the client. No smallest load. Goal for everybody: half of what every grain ship in the world carries in one trip (`granary.goal` 0.5) | `granary.js`, `grainprice.js` |
| **The sealed promise** (Max) | Seal, in %, how much better than last summer you will do; the highest promise **kept** wins | Bar: last summer's profit, or 5 % of net worth if higher (`promise.floor`); 0 to 500 % by steps of 5. What counts: every line of the books except buyouts and Trident prizes; buying or selling a ship is not in them | `promise.js` |
| **The missing crate** (Viktor) | First ship to search the right port | Three searches per company for the summer (`crate.tries`), each keeps the ship one day; each port is searched once, everyone sees which. A clue on 1 June then every 14 days, each splitting the possible ports about in two; the sixth (10 August) names the port. Never a seasonal or embargoed port | `crate.js` |
| **The makeover** (Augustin) | Buy one tired ship before 1 July; on 31 August: its value, plus what it earned (repairs already out), minus its price, per dollar of price | 85 % condition or more at the end (`makeover.need`). Augustin's five wrecks are the same for everyone, each gets its own; a June purchase at the broker under 60 % can be entered too | `makeover.js` |

- Why three searches: with a day's cost alone, computer companies searched every port they called at, and the crate was found in June, by
  luck, after one or two clues, in 6 summers of 7 (first summers, seeds 1 to 7, 2026-12-26). With three, waiting for a clue is worth
  something: found between 30 June and 26 July after three or four clues (seeds 1 to 6).
- Ties: the first to reach the figure (first sealed, first bought).
- **What counts in the granary** (`GRANARY.unload`, `feedsGranary`; owner's rule, 2026-12-30): grain (`cereales`) the company bought and sells in one of the
  three ports (`sellCargo`), no smallest load, no number of ships. Grain on a contract is the client's: it does not count. Until v0.114 only grain loaded
  with a button in Grace's window counted, a company's three best ships, most trips; a player who sold their own grain there got nothing, and no screen said
  so. Those loads no longer exist; one still at sea in a saved game counts when it arrives (`oldLoad`).
- **The fixed price** (`sim/trident/grainprice.js`, `grainDeal` in `sim/actions.js`; owner's pick, 2026-12-30): from 1 June to 31 August the three ports
  no longer pay the market price for grain. They pay what this load cost plus this trip: purchase, handling in both ports, fuel, port dues, the ship's daily
  costs at service speed. Result: $0, whoever plays and wherever the grain comes from; hull wear is not in it, as in every trade result of the game (1 to 9 $/t
  for ships of 25 to 39 years). No single price per tonne would do that: measured on three
  saves, the trip alone costs 3 to 90 $/t (a giant next door, a coaster across the ocean). It is agreed at departure (`cargo.fixed` { port, unit }),
  shown before buying, and does not move until the sale; reputation, first grade and the market have no say, and the sale does not move the market.
  Grain that left before 1 June, or a port changed on the way, gets the market price. Arriving after 31 August, the agreed price is still owed (or
  the market's if it is better), but the tonnes no longer count. Sailing slower than service speed leaves the fuel saved. No new city tender for grain opens there meanwhile; one already open keeps its price.
- **Rule 1, the granary**: if it is not full on 31 August nobody wins, and pirates stay around the three ports for a year
  (`state.sequels.pirates`, [09](09-sea-risks.md)). The window says so from 1 June. Full: +5 virtue for every helper on
  31 August (`granary.virtue`), and **proud crews**: every grain trip gives 30 days of experience (`granary.xp`) to the crew of the ship that
  made it. The trips already made are paid the day the granary fills, each later one when it unloads; a ship sold meanwhile gets nothing, and
  experience stops at the crew's last point. The window says it from 1 June, the ship's log says what each crew got.
- A dark cargo counts as a full hold for the countries and the flags (`dark.js` → `tridentUnload`).
- The crate, once found: hand it back (+8 virtue and 1 % of all companies' worth) or sell it (2 % and one star with the gang you
  choose, `grantStar` in `sim/mafia.js`; it also gives back a star a rival had taken). Sums fixed the day it is found.

## The thirteen games of v0.109

Kept by the owner one by one on 2026-12-26 (rules and numbers read on the review page first). Common to all: a ship entered before 1 July;
changing her restarts her count; a ship sold or lost can be replaced until 1 July only.

| Game (host) | How to win | Limits | File |
|---|---|---|---|
| **The great race** (Leo) | The same sailing ship lent to everybody: four legs, an ocean and back; first home wins and **keeps her** | Three roads a leg, each with its length, current, storms and odds of fair wind shown to all; the shortest has the worst odds. Each captain also knows the true wind of one road. Choose in the last `think` 5 days of the leg before; no answer: the road with the best odds. Fair wind 10 knots, foul 6, a storm 2 days. Tie: the captain who took the least time to choose | `race.js` |
| **The perfect streak** (Leo) | One ship; every cargo delivered on time, three quarters of the hold full or more, adds its miles; the longest streak of the summer | Late, too light or empty: back to zero; the best streak stays | `streak.js` |
| **Two cities, one harbour** (Petruța) | Every delivery in one of two small towns is a vote for it; on 31 August the town with more votes grows for good, and whoever helped it most wins, and wins that port | Ten votes per company, a quarter of the hold; both towns order twice as much all summer (`orders`) | `cities.js` |
| **The great work** (Petruța) | Nine pieces in nine ports, 1, 2 or 3 points by distance, to bring to one small port | One piece a ship, on deck beside her cargo, two at sea per company, half a day to load. All nine there: the winner chooses what the port becomes; otherwise nothing is built, and who helped most still wins the port | `light.js` |
| **The call** (Grace) | One rescue ship; nine calls near real storms; most people saved | First there chooses: the crew (points) or the cargo (0.25 % of all companies' worth at once; the coastguard brings the crew home) within 3 days. Nobody in time: the coastguard, no one drowns | `call.js` |
| **The whale road** (Grace) | Two ships; passing within 100 miles of a pod is a sighting; most sightings | One a week per ship and per pod. Five pods follow a current each, 30 to 60 miles a day; every Monday the map shows where each was just seen | `whales.js` |
| **The same cargo for everyone** (Max) | One odd cargo each, on the deck of the ship you choose; best price wins, the money is yours | Twelve ports buy it, never where it was loaded; prices move ±10 % each Monday; a sale lowers that port 30 % for a month | `cargo.js` |
| **Strange partners** (Max) | Richest with poorest, second with last but one…; the team whose profits beat last summer's most, on average | Partners share home bonuses (`company.guests`), can pass one contract at a time (kept 10 days), and no War room move is allowed between them ([14](14-rivalry-takeovers.md)). Four companies or more; prize shared | `pairs.js` |
| **The briefcase** (Viktor) | Two ships; first to call where it waits takes it; most days **at sea** with it | Everybody sees where it goes. A rival's entered ship already in port takes it on arrival. More than 20 days without calling anywhere: back to Viktor, who leaves it elsewhere | `brief.js` |
| **Who has the painting?** (Viktor) | One of 24 ships carries it and doesn't know; first to name her | Five clues shorten the list (to two names on 10 August); three names per company, one between two clues, sealed, opened together. Nobody finds it: her own company wins | `paint.js` |
| **The same bottle for everyone** (Augustin) | The same old coaster lent to everybody, same quay, with the same cash box (500,000 $) for goods; most earned by 31 August | A trip not finished doesn't count. The money is yours, the ship goes back | `bottle.js` |
| **The old lady still dances** (Augustin) | One ship over 15 years old; each contract delivered on time is worth her age in points | A quarter of the hold; trading has no deadline, so it doesn't count | `dance.js` |
| **The bottle at sea** (Augustin) | Three bottles thrown from any ship at sea; the one found farthest from where it was thrown | Each current is × 0.5 to 1.5 its usual strength this summer (nobody knows, bottles show it); 500 miles at least from any floating bottle; a bottle that lands stays there | `ducks.js` |

- **At sea**: `sim/trident/detour.js` (pass through a point, throw a bottle), `sim/trident/drift.js` (the summer sea, read in the map's
  currents: the only part of the simulation that reads them, with the sailing ship below), `ui/aim.js` (aiming a point on the map, with what the
  detour costs before you say yes: that window opens in the middle of the screen, like the others (owner's pick 2026-12-31; at the top
  left before). When it would hide the point you clicked, the map slides sideways to show it beside the window: `showBeside`, `ui/beside.js`). A detour
  can take fuel at sea when the tank would run short: it is priced in the same line.
- **The sailing ship** the race's winner keeps (`prizes.giveBoat`, `SHIP_TYPES.voilier`): [07](07-ships-crew-equipment.md), [08](08-voyages-routing-ice.md).
- Measured before writing the rules (36 old saves, no new run): a small port gets one or two deliveries a summer, hence the doubled orders; a
  rescue ship anywhere arrives within 12 days 60 % of the time, within 20 days 96 %; a rival can already be waiting for the briefcase 27 % of the time
  under 4 days at sea, 90 % between 8 and 14; the race's three roads all expect 38 to 56 days in all; an old coaster earns about 1.1 M$ in a summer.
- **Watched** on a few summers of old saves while building: computer companies alone bring two to five of the nine pieces, and mostly take the
  cargo rather than the crew.

## A passing host

`TRIDENT_HOSTS.guest`, out of the lists (`enumerable: false`): never announced, never drawn with the others, its texts scrambled in
`data/guest.js`. What it does is **left for players to find: say nothing of it in the changelog, the patch notes or the game's help.**
For whoever repairs the code: `guestYear` and `openGuest` in `sim/trident.js`; games `known.js`, `habit.js`, `wait.js`; `sim/far.js` and
`ui/farport.js` (a mooring outside the port lists: `FAR_IDS`, non-enumerable in `PORTS`, `MAP_IDS` once it exists); `ui/guestgames.js` (its
windows), `ui/guest.js` and `ui/guestvisit.js` (its picture, its sounds `sons/passage-*`), `ui/guestwords.js` (when it says something:
`state.passage`, and a few notes of the last games in `KEYS.passage`), `END` in `ui/wartridents.js`. Numbers: `TRIDENT.guest`. A loop over ports must keep using `PORT_IDS`.

Its card (owner's pick 2026-12-31: « appear in the same space as the advisors, within the same proportions of the card »; before, a small picture in a
corner that the mouse sent away) takes the place and size of the advisor's (`talkPlace` in `ui/toastplace.js`, shared by both), the page darkens around
it and stays playable. While `visiting()`, `filmOn()` is true: advisor, letters, small films and news wait, and time runs at `SLOW`. Music and ambience go
down to `LOW` (`audio.lower`). A click on the card or Escape sends it away, never the mouse. A big film that opens cuts it: its sentence is not counted as
said and comes back. The first time on a computer (`met` in `KEYS.passage`), the sentence is one of those with a voice (`voiced`).

## The prizes

`tenth(state)` = 10 % of what all living companies are worth together (`share`, at least 1 M$).

| Host | Prize |
|---|---|
| Leo | A new ship shown a year ahead (`yearShip`: never a tanker, never the one of an earlier year); if she is worth less than the tenth, the difference comes in cash with her |
| Petruța | A harbour in your name for good, among the ports holding your flags (`company.harbours`): you pay no port fee there, rivals pay you theirs (`game.arrive`, `portFeeK`), and that port's home bonus is added to yours ([03](03-home-ports.md), the one exception to one bonus per company; the card shows each port's bonus before you choose, and says when it would add nothing). Its company's ring and a trident pin mark it on everybody's map. Nobody else can win it while your company exists (`harbourOwner`) |
| Grace | Her word: a year of contracts from the maritime council (« The maritime council's contracts » below). And the moral compass moves 20 points that evening: towards order (and +15 virtue) or towards chaos, and its neutral point 5 the same way, for good ([10](10-world-events.md)) |
| Max | The tenth, in cash |
| Viktor | +20 trust, or −20 trust for a rival (never under 30), or the next fine, detention or seizure wiped once (`favour.js` `spare`, read before the Mafia's own cover, [11](11-grey-black-trade.md)) |
| Augustin | An old cargo ship from his cellar that never wears (`wearK` 0) |

- Prize money goes to the books' `trident` line: not taxed, outside the shareholders' promise. Ships carrying `gift` are not counted by the
  shareholders' ship limit and the board never sells them (`pact.js` `pactShips`), for the company that won them only; they do count in large-fleet costs ([12](12-finance-bank.md)).
- From a company's fourth win (`record`), two prizes the same night: the host's, and another one of its choice.
- **Record « Le grand capitaine »** (`capitaine` in `sim/honours.js`, [15](15-victories-honours.md)): four tridents; winning more takes it. Its
  perk is that second prize, so losing the record does not lose it (`keeps`). It cannot be contested in the war room (no `PROOF`), reopened
  there or left as a guarantee (`SIZE_IDS`), nor pawned (its perk never stops, so the pawn would cost nothing).

### The maritime council's contracts (`sim/trident/mandate.js`)

Grace's word opens the council's contracts to the winner for `council.days` (365) days from the night (`company.mandate` { until, done, pay, signed }; won again, the
year starts afresh). **Not balance-tested.**

- **The offer** (`councilContract` in `sim/prospect.js`, called by `offerReserved` in `sim/game.js` on arrival, when a ship is free again and every day):
  for each free ship, in the port where she is, one contract cut for her (`fittedContract`), usual pay × `council.pay` (1.5), clean goods only
  (`isCleanGood`: no fossil fuel, nothing polluting), never from or to an embargoed port, never an urgent, golden or ice-season one. `c.council`, no shipper
  (`client` null: always pays, `foulPlay`), no trust asked, blacklisted companies too as long as the port of arrival is open to them. Another of your ships'
  offer does for her when it fills half her hold; a new one comes when it expires. No other company sees it (`cargoOpen`).
- **One at a time per company**: while one is aboard (`councilAboard`), the others stay in the list, greyed, with the reason (`contractBlock` key `council`).
- **On time**: `council.trust` (2) and `council.virtue` (2) through `earnTrust` / `earnVirtue`, so about 1 each at 55 and less near the top, on top of what every
  delivery gives. The card shows the exact figure (`councilGain`, a useful cargo's own virtue in the same sign). Late: the usual penalty and nothing more.
- **On screen**: first in the ship's Contracts tab, navy edge, the council's plaque (`conseil` in `ui/shipperlogo.js`: the compass rose of its room's floor, brass and cream on navy, owner's pick 2026-12-30),
  « payé 50 % de plus ». It does not count against a golden deal (`goldenShown`). A note says when the year is over and how many arrived on time.
- **Computer companies** get the same offers and weigh them like any contract; the respect brain counts their trust and virtue. What the year is worth when they
  decide how hard to play Grace's game: the extra pay on what their best ship able to carry clean goods earned on contracts in the last year (`mandateWorth`).
- What it can bring, offers drawn on saves, no game played: at most about 3 M$ in the first year for a one-ship company worth 5 to 6 (Max's bag: 3.8), 18 to 21 M$ with
  thirteen ships in years 6 to 10 (bag 56 to 77). With every ship carrying one at once, up to 13 M$ in the first year: hence one at a time.

**The confidential cargo** (`c.sealed`, good `scelle` in `data/goods.js`: hidden from every list of goods, so no market, port or record sees it). Knobs:
`council.sealed`. **Not balance-tested.**

- **Once in the year**, after `after` (3) council contracts delivered on time (`mandate.done`, `sealedReady`); a message says so. Grace's prize does not announce it.
- **It waits everywhere**: an offer in each port where one of the company's free ships calls (`sealedContract` in `sim/prospect.js`), except embargoed ports, until one ship signs
  (`sealedSigned` removes the others) or the year ends. To a port `nm` (3,500 to 7,500) miles away, or as near that as the ship can go in one leg. Its deadline runs from
  the signature (`c.leg`).
- **Any ship, any quay** (tankers and gas carriers too): parcels, 40 t for the code alone. **The same pay for every ship**, fixed on the prize night (`mandate.pay`): `share` (2/3) of what
  Max's bag would have been that evening. 2.5 M$ on the owner's save in the first year, 6 to 9 M$ in the third.
- **Name and weight blacked out** everywhere (`goodsTitle` in `ui/panel-ship-kit.js`, `loadText` in `mandate.js`), and nobody, code included, knows what it is. Customs may not open it:
  only a contract, so no search applies to it.
- **On time**: `trust` (6), so about 3 at 55; no virtue, the press knows nothing. Late: the usual penalty. It counts as a council contract: one at a time with the others.
- **What follows**: `news` (7 to 14) days after the delivery, one of six odd, kind news items about that city (`AFTER_NEWS`, through `state.aftermath` with `calm`,
  published by `aftermathDaily` in `sim/dark.js`). It never names the company, the council or a cargo: the player guesses.
- **Elsewhere**: see below.
- **Left to the player**: a regular line and a captain at the helm never sign it (`sim/orders.js`, `o.noJobs` in `sim/ai.js`). Computer companies weigh it like any contract.

**The confidential cargo, sailed elsewhere** (`sim/trident/elsewhere.js`, window and letter in `ui/elsewhere.js`; knobs `council.sealed.elsewhere`). **Not balance-tested.**

- **Nothing announces it**: neither Grace's prize, nor the contract, nor a message. Once the cargo is signed, if a gang gives the company at least `star` (2), the phone it gave
  her in the ✮2 film rings (`elsewhereDialog`; the picture is the film's, `ringingPhone` in `ui/biggang.js`; it buzzes in time with `sons/telephone-gang.mp3`, `RINGS`): the council's seal was seen. One city only (`elsewhereOffer`): the highest star under ✮4, the nearest if equal, that the ship reaches in one leg;
  never a gang with a grudge or a vendetta against the company, nor an ice port (Sabetta: no town there).
- **Everything is written before the choice** (rule 1): the pay × `pay` (2) and one more star with that gang (`grantStar`), against the trust of an abandoned contract
  (`ABANDON.trust`, 15), the end of the council's year and no confidential cargo ever again (`company.sealBroken`); pirates on the new route. Closing the window = deliver to the council.
- **On the way** (`sailElsewhere`): `c.to` is the gang's city, `c.councilTo` the port where the council still waits: its other contracts stay closed. Same deadline rule, late = less pay.
- **On arrival** (`deliveredElsewhere`): all of the above at once. The ship is not marked by the embargo, since this cargo is written nowhere; virtue does not move and nobody accuses the company.
  It counts neither as on time nor as late.
- **`letter` (3) days later**, a letter from Grace, two sentences, no reproach (`graceLetter` note). Her word can be won again: the year and its contracts, without the confidential cargo.
- **7 to 14 days after the delivery**, the newspaper: the city « experiences a new economic boom », and it does: its port grows by `size` (1) for good (`state.trident.built`), for every company.
- **Computer companies**: those that would sell Viktor's crate (`sells`: shadow leaning or blacklisted) do the same when they sail (`rivalElsewhere`).

## What several games share

- **A ship on loan** (`ship.lent = { by, until }`, `sim/trident/lent.js`): works for the company but is not hers. Worth nothing in the accounts
  (`shipValue`), left out of the fleet count, its costs, the shareholders' limit, records and takeovers (`core.ownShips`); can't be
  sold or given as payment in the war room, crew and equipment can't change; if the company goes bankrupt she leaves with the rest of its fleet (`ruin` in `game.js`). After `until` it takes nothing more (`heldWhy`) and leaves once its holds are empty.
- **A port that grows for good** (`state.trident.built = [{ port, by, year, draft, size, repair, terminals }]`): applied by `works.syncWorks`
  with the great works, so one game's ports never leak into another.
- **A point at sea**: [08](08-voyages-routing-ice.md), « Through a point at sea »; a game answers in its `passed(state, now, ship, spot)`.
- **A stop on the way** (`sim/trident/stop.js`, owner's pick, 2026-12-31): a ship that already has somewhere to go calls at the challenge's port with her
  cargo aboard, does the task, then sails on by herself. Four games need a port call (`stopPorts`): *The missing crate* (search, one day), *The
  great work* (load a piece, half a day; or drop one at the site), *The same cargo for everyone* (sell), *The briefcase* (take it). Nothing is
  abandoned and no rule is added: late at the client's, it is the usual late penalty ([05](05-contracts-clients-payments.md)), said before the yes
  with the days, the fuel, the port fees and the tolls (`stopQuote`). How she leaves her route: [08](08-voyages-routing-ice.md), « A stop on the way ».
  - **Refused** (`stopBlock`): dark cargo, hidden parcel, special or confidential cargo, a dive on a wreck planned or under way ([11](11-grey-black-trade.md)), a ship held, a hurricane decision waiting, an unlisted
    anchorage, the sailing ship. Refused too: a port that would not take her, tanks too small, there after 31 August.
  - **Given up** at any time before the port (« Reprendre sa route », `dropStop`). When the stop is no longer any use (crate found, piece gone,
    briefcase away, summer over), she goes back to her route by herself and a message says so (`stopsDaily`).

## On screen

- **1 June**: the film (`tridentFilm` the first year, 43.1 s; `tridentYear` later, 21.5 s, the wheel stops on the game; one tenth slower than the
  original take, same pitch, owner's pick 2026-12-26), then the challenge
  window `challengeDialog`. The film follows its song (`TRACKS.trident`,
  `tridentYear`, [../musique-suno.md](../musique-suno.md)); « Passer » skips it.
- **The window of the summer, « The race »** (owner's pick, 2027-01-01; before: bullet points and rows). One look for the nineteen games:
  - On top (`summerStage`), the bay of the June film at sunset, the host and the line he says. One plaque per company, in the order of the ranking, and its
    ship (`racers`: the ships of the game when it asks for some, otherwise her biggest) sailing to the host's trident. She has sailed the part of the
    summer that is over, times her score over the leader's (`lanes`); in *The great race*, the part of the course she has done. The days left are written in the
    water left in front of the leader; the sun goes down as the summer goes. Pennants = what is counted one by one (`PENNANTS`).
  - Nobody is ahead before the end in *The sealed promise*, *The crate* and *The painting* (`ABREAST`): those who play sail side by side, the others wait at the quay.
  - Below, two plaques: the name, how to win and the rule that limits it (`win`, then `rule` or `limit`, `data/trident.js`); the prize with its object. In the hover:
    what the prize gives, « Ne pas jouer ne coûte rien », the rest of each company's score (`SHOWN` lists the games that write it), what settles a tie.
  - Then what you can do. A ship is one card (`shipCard`): her name, the road she is on and how far along, the port and the day she gets there, one button
    or box. « Trop tard » in red when she gets there after 31 August, in the games where that trip then counts for nothing.
  - A passing host keeps his own plain window. Checked for two to four companies; a real game can hold five since
    2027-01-02 ([16](16-ai.md)), and *Ten flags* was looked at with five (they fit at 1920, 2560 and 3440 wide), not the eighteen others.
  - Words on screen in English, the same day of the same game with four companies, all nineteen together: 4,128 before, 3,256 after (*Ten flags*: 272, then 151).
- **All summer**: an opportunity card (`challengeCard`; *The granary*, *Two cities* and *The great work* name their ports on it as buttons that open
  the port, `GOAL`; the granary's window has the same buttons, a name in the text would only flash the city behind the window), what is left to do in the important notifications (`challengeAlerts`), a line on the
  ship's page and the tick next to the destination (`shipChallenge`, `errandTick`), « Fouille du port » on the map.
- **Petruța's two delivery games ask for nothing** (2026-12-31): *Two cities*, a line says that delivering there is a vote (`voteLine`) and a trident stands beside
  the two cities in Set sail (`voteCity`). *Ten flags*, a big framed box with the company's pennant, already ticked (`flagBox`, `.tri-plant`): unticked, it goes grey and
  says the flag is saved. It is on the departure card, on the ship's page at sea or in port with goods to sell there, and, shorter, on the ship's card in the challenge window (`plantCard`).
- **A stop on the way** (`ui/stoprow.js`): in the window of the four games, the ships that can stop, soonest there first (`MOST` 3 lines), each with what the
  stop does to her contract in signs (on time, or days late, money and trust lost) and a button; for Max's cargo, the three ports that leave the most. Then a
  window that says everything (`askStop`: dates, fuel, fees, tolls, the late box in red, pirates, inspections, fragile coast, gang, embargo), with the new road
  drawn on the map. A double click on one of these ports, with a ship already under way selected, opens the same window. On the ship's page: both dates and
  « Reprendre sa route ». Lateness everywhere (ship's page, fleet, notifications) counts from the client's port, not from the stop (`dueAt`).
- **Where the granary is played** (2026-12-30): in the trade tab, like any other grain. Its card names the three ports before buying, and « 🔱 grenier »
  (`grainTag`) marks them wherever one chooses where to sell. The three names on the buy card open the purchase with that port already chosen. In Set
  sail, a trident stands beside the three cities for every ship (`grainCity`; not when a contract takes her there), and the departure card says how many
  tonnes and at what price, or warns that she arrives after 31 August (`grainCityLine`). Price lists (port, markets) say « 🔱 prix fixe » (`fixedGrain`). The ship's page says it while the grain is on board (`shipChallenge`). Grace's window
  (`ACTIONS.granary`) has nothing to order: how full the granary is, where to deliver, where grain is bought, and your own grain on board (`ownGrain`), with a
  word when it is bound for a port that does not count.
- **On the map, all summer** (`ui/maptrident.js`, drawn with the port names; `ui/mapsummer.js` for what floats: race, calls, whales, briefcase, bottles): *Ten flags*, every company's pennant on its port, yours a bit
  bigger; *The crate*, a cross on searched ports and a « ? » crate on the possible ones once `FEW` (16) or fewer are left, sooner with « Les
  montrer sur la carte » in the window; *The granary*, a sack on the three ports, as full as the granary; *Ninety days*, a tick on the flag of
  the countries your ship has done. Nothing for the promise and the makeover. Hovering a port says it in words (`summerTip`). A mark takes
  the spot that covers the least (`placeMarks`): names move around it, and no name is lost because of it.
- **Won**: the special edition of « Le Perroquet bourré » (`specialEdition`), then the front page of the newspaper for 16 days.
- **What Grace says in the granary game** follows the granary (`hostSays` in `ui/summerstage.js`): her call in June (`say`), « Le grenier est plein… » from the
  day it fills (`full`, `data/trident.js`), then her words of the newspaper once the summer is over (`data/tridentpress.js`). Not full on 31 August, the
  headline and the news tell a partly filled granary (`head`) from one where not a tonne arrived (`bare`).
- **15 September**: `tridentEvening` chains `tridentNight` (16.9 s: the host celebrates beside the winner, `ui/happyfaces.js`), the card, one
  `tridentPrize` per prize (10 s for every host; yours after `choiceCard` when there is a choice) and `tridentNext` (13.8 s). It plays whole
  whoever wins (owner's pick 2026-12-26). Grace's prize shows how the compass moves: the winner wins the maritime council over, row by row, and
  nobody votes (`council` in `ui/tridentcouncil.js`, asked by the owner 2026-12-26). One song holds the whole evening, « A Moment of Triumph » (`TRACKS.tridentNight`, `cueSong`): each film
  starts at its own second of it (`EVENING` in `ui/challenge.js`), and it loops only under a card. The crowd and the fireworks are sounds the
  films start (`EVENING` too, `playCue`), music on or off; « Passer » cuts them. No crowd for Viktor's favour; prize fireworks for Leo, Petruța and Max.
  Skipped or not, the card (`nightCard`) always comes: the ranking, then one line per prize that names who gains and who pays, « vous » when it
  is you, green when you gain, red when you are the one who pays (`prizeLine`).
- **A computer leader who wins brags on that card**, above the ranking: portrait, name, one line for the game it won (`last.brag`, `TRIDENT_BRAGS` in
  `data/leadertrident.js`, owner 2026-12-30; when it speaks: [16](16-ai.md)). A new game needs its line for each of the four leaders, or the winner says nothing.
- **After the evening**: when you win, a computer leader who took part says a word in its box (`leaderTrident` in `sim/leadersay.js`, [16](16-ai.md)).
- **In the war room** (`ui/wartridents.js`, owner's pick 2026-12-26): from your first trident on, a console replaces the four chairs along
  the far wall. One place per host, in the order of `AT`; a bare base says whose trident is still to win. In the middle a globe, until the
  record « Le grand capitaine » is yours: the great Trident then stands there, and leaves again if a rival takes the record. Only your own
  wins show. Pointing at a place gives the years and games of that host's wins. The room's pictures are painted in advance
  ([14](14-rivalry-takeovers.md)), the tridents drawn on them with `tridentImage`, the same ones as in the films.
- Scenes or animations off: no film, the windows and cards alone.
- While a film or its card covers the screen, the map behind it is not drawn (`stageShown` in `ui/challengefilm.js`, read by `loop` in `main.js`).
  The owner saw the presentation lag on v0.111: the hidden map took more than half of every picture in Firefox (measured 2026-12-29 without a
  graphics card: 12 to 24 pictures a second with it, 43 to 56 without it and with the sea and the sunset computed row by row, `noiseRow`).
- The films' own words are bilingual inside their files (`tools/i18n-ignore.json`, `files`).

## Computer companies (`sim/trident/minds.js`, `plans.js`, `seaplans.js`)

Same rules, same clues, no date or sum that triggers anything by itself: each move is weighed by what it costs (days, a loss-making trip)
against the prize's worth × its odds (one in as many companies as are left).

- `tridentDay` (daily): choose the ship for the tour (fast, shallow, versatile holds), seal a promise read from last month's result with some
  daring or caution (a keen leader: closer to what it believes it can keep), tick searches and save flags for ships at sea (three flags kept until
  August unless a rival's stands there; a keen leader keeps more, the younger the summer, since a flag planted early has all summer to fall).
- **A stop on the way** (`stopOver` in `plankit.js`, 2026-12-31): in the same four games, every other day, the ship at sea for which a port close to her
  road (`ASIDE` 2 500 nautical miles aside at most) is worth more than the days and money it takes. Never at the price of a late contract, never where a gang
  or a fine waits, never two ships for one port. NOT balance-tested.
- `tridentWreck` (the makeover): a find of June if there is one, else one of Augustin's five, drawn among those whose price **plus repair to
  the required condition** fits what the company allows itself for any used ship (`shipBudget`; a leader: `Expert.wreckMoney`), on a loan if
  needed. It is the month's ship purchase, not an extra one. Fleet full (pact or head-office costs): the least valuable ship makes room, if
  the restored wreck is worth more; a leader only trades a ship held for `K.swapDays`. No other ship is bought until she is restored
  (ordinary companies).
- **One ship over the limit for the wreck** (`wreckOver` in `brains/base.js`, 2026-12-29): a leader at the shareholders' limit with no ship to
  trade takes the wreck as one ship more, one only, as a player may. Only if the prize (times its chance) and what the wreck gains in value
  are worth the shareholders' cut until 31 August (6 % of the profit), and never when a promise that looks broken would make the board sell a
  ship at the June meeting because of it. After 31 August she is sold if the fleet is still over the limit (`mind.wreck`, `overLimit`), kept
  if the limit has risen. Before, two rules of the leaders shut them out together (no purchase past the limit, no swap before 24 months): with a
  full fleet none could enter in the first two summers. Sixteen saved years, June only, before and after: two companies or more enter in 6
  then 12 of them at Normal, 8 then 14 at Very hard; nobody in 4 then 1, and 2 then 0. In eleven of them played on to October (Normal), 15
  wrecks were taken over the limit: 10 kept, 5 sold, no company bankrupt. When the board sells a ship anyway, the leader names one that is
  not in the running (`cede`): it first gave away the wreck it had just bought.
- `tridentStays` / `sellOwn`: a ship in the running (tour, wreck) is not sold by choice before 31 August; an empty till still can.
- `tridentMove` (a free ship in port, before looking for freight): search here, go and search when few ports are left, buy grain or go and
  buy some, repair the wreck (on a loan if needed).
- **The granary is filled together** (`grainplan.js`, 2026-12-28). Each company's share is what is still missing, in proportion to what its
  grain ships carry, a fifth more (`over`); it is worked out again on what is left each time, so the others top up when a player brings
  nothing. A load that fills this share is worth its part of the prize and of a small goodwill (`care`, 1 % of net worth: an empty granary
  means no trident and a year of pirates), or what it adds to its tonnes in the ranking if that is worth more, times the chance the granary can still be
  filled. The load and the trip are paid back (the fixed price): only the ship's days count against it. A free ship buys grain where it is, or sails up to 12 days empty (`far`) to buy some; fetching is only for
  filling the granary, never for the ranking alone. It buys with its cash, keeping the fuel, a month of costs and `keep` (0.3 M$), and at least `least` (40 %)
  of a hold; it sells on arrival (`granarySells`). Freight ending in a grain port is worth a little more (`lure`). The crew's experience
  counts too: thirty days ahead, at what a trained crew brings (`crew`, 12 % of a day's earnings), less as the crew nears its last point.
- **The lent coaster** (*The message in a bottle*, 2026-12-28): the Hard and Very hard players value every port with what is left in her box
  (`brains/planner.js` `sight`, `moneyFor`), count only the days she still has before 31 August, never send her empty on a company errand
  (a missing port of the records, a gang), and repair her only as much as the inspectors ask (`brains/base.js` `repair`).
- The crate: a computer company waits for clues while the possible ports outnumber all the searches the companies still have (× its own
  patience, drawn each summer), then goes (`crateHunt`).
- `tridentLure`: dollars added to a voyage that **already pays** and helps the challenge. Used by the older AI (`ai.js`) and both kinds of
  leaders (`brains/base.js`, `brains/planner.js`). The promise counts too, for every company: a voyage that ends before 31 August is worth its
  share of what is still missing, so late August prefers the trips that come home in time.
- The thirteen later games: one plan each, `{ day, lure, move }`, in `plans.js` (ports) and `seaplans.js` (sea, and the painting), shared tools in
  `plankit.js`. They know what a player sees: the odds of the roads and their own secret, Monday's whales, the usual currents and the
  bottles already drifting, the names still possible. Every move is priced (days, fuel, the late contract it would cause: never that). What a
  good summer is worth, to weigh one more step: `LEG`, `SUMMER`, `VOTES`, `PIECES` in `plans.js`; `CREW`, `SIGHTS`, `FAR`, `STRETCH`, `GOOD` in `seaplans.js`.
- Prize choices: `aiPrize`, `aiSecond` in `prizes.js` (second prize: the one worth most to that company, cash at equal worth).

### Leaders go harder for the prizes that help their own victory (`sim/trident/aims.js`)

Owner's « yes please », 2026-12-26. Before, a prize was worth the same to everybody. A leader (`company.ai.leader`) now adds what tonight's prize
would bring to the victory it is after, in points of its own road (`closeness.js` `ROAD`), each point paid at `AIM.point` (2 %) of its worth or
its brain's own price if higher, more near the goal (`AIM.near`), at most `AIM.most` (a quarter) of its worth for one prize. A point it
already has is worth nothing, so nothing switches at a date or a sum. Ordinary companies have no such pull.

| Victory | What it goes for |
|---|---|
| Sole master | Leo's and Max's money (weigh twice a rival, pay a buyout); a little, Grace's virtue and Viktor's trust or doubt (the shareholders' vote) |
| Most respected | Grace's virtue (the compass choice; the council's year counts for everybody, `plainWorth`) and Viktor's trust while some is missing (the lower of the two counts most); money until office level 3 |
| Legend | Every trident, whoever the host, towards « Le grand capitaine »; the fourth much more. Nothing once it holds the record or five |
| Ghost fleet | Grace's compass towards chaos (in proportion to the blacklist), Viktor's wiped punishment, and the crate itself: sold, it brings a gang star |

`keen` (0 to 1: half for one point of road) is how much it plays to win. Where an ordinary company counts one chance in as many companies as
are left, a keen leader counts its chance against those who really want it too (players, other keen leaders), then reads the ranking as
the summer goes by: one more step is worth most when it takes the lead (`stepWorth`). In each game: *Ninety days* and *Ten flags*, voyages that
count weigh more, flags are held back; *the granary*, more tonnes (virtue counted once, grain on its way counted);
*the promise*, a figure closer to its limit; *the crate*, the search is worth more; *the makeover*, the best wreck instead of one at random.
On the night, `aiPrize` takes the choice that helps its road (`opt`).

- Still true for a keen leader: no loss-making voyage becomes good (`tridentLure`), and no money beyond what the company already allows itself.
- Looked at on five test games (third and sixth summers, 2026-12-26), same summers with the old and the new code, too few to measure balance:
  keen leaders make 3.6 grain trips instead of 1.6, keep 4.7 flags instead of 3.9 and still have some to plant in August. *Ninety days*
  hardly moves (5.3 countries instead of 5.2): Leo's prize already pulled everybody. *The crate* hardly moves either.
- **The granary's goal**, 1.2 trips of every grain ship at first, now 0.5 (owner's pick, 2026-12-26): with computer companies alone it ended
  between 6 and 59 % full in five test summers and nobody ever won; at 0.5 they fill it in two of the five, and a player's trips tip the others.
  In the twenty full games of v0.109, played by the test players, they filled it in 2 summers of 10 (the others 8 to 98 % full).
- **Computers taught to fill it** (owner's ask, 2026-12-28; the goal stays at 0.5). Before, a ship loaded grain only when it happened to be empty
  in a grain port, and each company counted only its own chance of the prize. Ten of those summers replayed from their saves with the
  game's own Very hard leaders: 7 full before the change (on average day 59), 9 after (day 11 to 40), the last one 65 % instead of 36 %.
  Four of them with one company that brings nothing: all full, day 28 to 54. The winner makes more trips than before in most of them.
- **The lent coaster**: six summers replayed the same way, Very hard: 18 of 24 coasters end with a gain instead of 7 of 23, the middle one
  +0.4 M$ instead of -0.5 M$. In one of them a single gang job brought the Shadow's coaster 15 M$. Single summers from saves, not a balance test.

## Owner's design notes

- The window of the summer (2027-01-01), on a design review that said it looked like a form: « agreed. lets make the trident agent work on it. » Two samples on *Ten
  flags*; picked: « A: the race », over the companies' quays side by side (B). Four companies at most in the pictures: « Why is there a test with 8 companies? »
- A stop on the way (2026-12-31): « the player also thinks that we should also give the opportunity to let players interrupt their current mission to
  participate to the trident mission. » Picked: « Yes, she stops and the client waits »: she stops with her cargo aboard, then sails on by herself; if that
  makes her late, the usual late fee applies, seen before confirming. Not offered as better: dropping the contract at sea (abandoning stays the emergency
  way out), or a client who forgives the days (free, so no choice).
- The granary (2026-12-30), after a summer where the owner brought the most grain and lost: « It's a game where you need to bring grain in some ports. and when you
  bring grain in some ports, it doesnt count. » A smallest load to count (a quarter of the hold) was offered: « nope, it shouldnt stop doing non sense ».
  A button to load grain from Grace's window: « Who in its right mind would go on grace's card to buy grain? ». Contracts: « Why would a contract count? it's
  literally not our grain. it's the client's grain. are we stealing grain in Grace's game? ». So: bought grain only, bought and sold where grain always is.
  Then, the same day, the price: « We could still have the grain sold here at a very low fixed price for the challenge limited amount of time, so it only
  covers the ship's costs. This would fix the whole situation. There should have a trident icon when you set sail to one of the affected cities. »
  Not balance-tested. Four summers from saves, computers alone, with the fixed price: full four times, in 5 to 18 trips (three times of four at the market price).
- Grace's prize (2026-12-30): « we have a major flaw about the prize of Grace : it's worthless early game. » Turned down: a special job a month or a top crew
  (« You come up with... a contract »), a share of rivals' contracts or a rival's ship (« How doest this idea align with Grace, representant of reputation and order? »).
  His own design: « What if it allowed you to unlock Sea council contracts. These would be conracts only reachable for 1 year, that are paying more than the usual
  contracts, and that are also making you win more trust and virtue when done. the compass move is also kept. (so Shadow is still finding some interesting parts in
  this trident : early game, the extra trust and cash is appreciated, late game, the compass move is huge) »
- The confidential cargo (2026-12-30): « could we also make one very lucrative contract that is a secret contract? (we do not know what we transport, it's
  confidential) »; on the proposal: « this works... » Never write anywhere what it was.
- Elsewhere (2026-12-30): « i wonder if we should introduce an option where, when you are Mafia level 2, you could ship it elsewhere.... ». His words for the newspaper: « [the embargoed
  city] experiences a new economic boom. A city where $ cash is now king again. » He picked « It really grows » over a line in the newspaper only. Grace takes the blame, and her
  letter is the lore keeper's. Refused there: any hint of it on Grace's prize; medicine or people as the hidden cargo.
  The words on the phone are his too: « The boss knows... I thought you'd wanna know... », in French « J'appelle pour ce que tu sais... parce
  que le patron sait... » (2026-12-31). He phones because he is in his own city, far
  from the ship: « he can wait on the quai but he cannot meet the player ». On which phone: « They literally give me a burner phone on the 1st star. »
  (the ✮2 film). The ring is his file, « cut properly to get the ring ».

- *Ten flags* and *Two cities* (2026-12-31): until v0.115 a delivery counted only if a box was ticked. « Why would this be needed to be ticked? » Picked: every
  delivery counts, the box of *Ten flags* only serves to save a flag. « Yes, that works, make the box to untick obvious ».
- Grace's words in the granary game (2026-12-30): « it doesnt make sense », « there's no coherent speech ». He wrote the lines himself, June, full, won and
  partly filled, French and English: keep his wording.
- Leo's and Max's big money (2026-12-28), after the twenty games of v0.109 (Leo's first ship worth about a whole company, and the games not
  decided by it): « that's exactly the goal : big prize that do not look your victory » (look = lock). They stay this big.
- The granary: « Please teach the players to fill the granary as well » rather than a smaller goal (2026-12-28).
  « should we give more prize to this game in any shape? (Not.money, but something else?) »: « Proud crews », picked the same day. Turned
  down: quiet seas around the three ports (« not really interesting for shadow »).
- The makeover (2026-12-29): a player (Tom, an AI playtester) won it alone, his two rivals at 4 ships of 4. Picked: « Yes, one ship over, like the
  player » for rivals with a full fleet, an exception to « Never buy past the limit » and to the 24 months before a resale, for this wreck only.
- « i would rather have time limit events where every player can participate and compete for a real prize » and « What if advisors were
  giving challenges? » (2026-12-25): one yearly challenge, interesting for every play style, hosted by the advisors. This lifts the earlier
  rule « advisors give no gameplay bonus » for this event alone.
- What he turned down: duels between two companies, games for one play style, votes by delivering, things that happen all the time, pure
  luck, sides that leave someone alone (« At 4 players, 3v1 is unwinnable »).
- « i want the players to not be able to anticipate too much »: in September only the prize is told.
- No cup: « if we call it the trident, it needs to be a trident, and declined for each advisor ».
- Leo's prize: a ship that changes every year, announced at the start, no tanker, « i would scale it depending on the total asset of the
  players ». Viktor's: « I want to hit people », floor 30. Crate: « virtue AND REWARD ». Ten flags: « one of the ports with your flag
  should be the one you win ».
- The games show on the map while they run (« B », 2026-12-26), and the ceremony is never shorter when a rival wins: « We need to show it's an
  important event for the game. the ceremony stays, even if you lose. you can always close it, and read who gets affected by what. »
- The tridents stand in the war room (2026-12-26): « On the wall of the war room […] so we have a better space to put them »; « yes it works »
  to the picture of the console.
- The thirteen later games (« Alright, let's build the rest now », kept one by one, 2026-12-26). The briefcase takes two ships: « 3 is still a big
  advantage for bigger companies »; the whales too. The race: « how about making them sail? », and the ship that stays: « leo would make a very modern
  ship to mimick the old sailboats ».
- From the second year the June wheel stops on the game; the six lanterns name next year's host in September (2026-12-26).
- Measured before writing the rules (test saves and eight recorded games, no new run): a company makes about 23 deliveries in 92 days, 7 per
  ship; a ship's best three months cover 6 countries, 11 at most, about 25 possible; all companies together are worth 148 M$ in the
  third summer, 581 in the sixth, 3 198 in the tenth; four companies call at about 36 of the 66 ports in a summer (hence the day a search
  costs, and the three searches); summer profit beats the promise's bar 44 % of the time; second-hand ships earn 18 % of their price in three months.
