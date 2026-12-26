# The Seven Seas Trident (« Le Trident des Sept Mers »)

Every summer an advisor sets one game for **every** company, computer companies included. The winner takes the host's trident and
prize on the night of 15 September. Ignoring it costs nothing. Built in December 2026 (PR of v0.108), **not balance-tested**.

Code: `data/trident.js` (dates, hosts, games, every number: `TRIDENT`), `sim/trident.js` (the year), `sim/trident/*.js` (one file per
game, the prizes, what a company does, the computer companies), `ui/challenge.js` (windows, cards, the evening), `ui/challengefilm.js`
(the full-screen stage), `ui/specialedition.js` and `data/tridentpress.js` (the newspaper), `ui/trident*.js` (the films).

## The year

| When | What happens | Code |
|---|---|---|
| 1 June | The host sets the game: film, then the challenge window. First year: the host is drawn at random; later years: the host named in September. A game comes back only once all of them have been played | `open` |
| before 10 June | *The sealed promise* only: seal your figure | `promise.until` |
| before 1 July | *Ninety days* and *The makeover*: choose or buy your ship | `signBy` |
| 1 June to 31 August | Live ranking (`tridentRows`), except the promises, sealed until the end | `rows` of each game |
| 31 August, evening | Ranking frozen (`now.rows`), winner named, special edition of the newspaper (earlier for *The missing crate*: the day it is found) | `close`, `tell` |
| 15 September | The night of the Trident: the winner lifts the trident, chooses the prize, and the lanterns name next year's host. Only next year's **prize** is told; the game stays secret until June | `gala` |

- Never the same host two years running (`drawHost`). Draws use `rand01(state.seed, 'trident', year, …)`: `state.rng` is not consumed.
- Fewer than two companies left: no challenge that year.
- Loading an older save: `state.trident` is created empty (`sim/migrations.js`); the first challenge opens on the next 1 June.
- A prize left unchosen, or a crate left undecided, can still be settled from the important notifications until the next 1 June; it is
  then settled for you (`settlePending`: what a computer company would choose; the crate goes back to Viktor).

`state.trident = { next, now, last, wins, done, ships, summer, mark }`: `next` the host named in September (and Leo's ship),
`now` this summer's challenge (`{ year, host, game, t0, end, gala, closed, rows, won, profit, ship, data }`), `last` the last evening
(prizes given, `pending` choices, `crate`), `wins` every victory `{ year, host, game, cid }`, `done` games already used, `ships` Leo's
past ships, `summer` each company's profit last summer, `mark` its books on 1 June.
Ships carry `errand` (`{ k: 'flag' | 'search', port }`, chosen with the destination, dropped if the destination changes) and `gift` (the
host who gave the ship). A company carries `harbours` (the ports won from Petruța) and `favour` (Viktor's friend).

On screen the Trident's sign is 🔱, drawn in the game's icon font (`trident` in `tools/icons/more.mjs`).

## The six games

| Game (host) | How to win | Limits | File |
|---|---|---|---|
| **Ninety days around the world** (Leo) | One ship per company; each new **country** where it unloads counts for one | Cargo of at least a quarter of the hold (`load` 0.25). Changing ship before 1 July restarts the count | `ninety.js` |
| **Ten flags** (Petruța) | Tick « plant a flag » on a delivery; most flags standing on 31 August | Ten flags for the summer (`flags`); a rival who plants there takes yours down, and it is lost; at least a quarter of the hold | `ten.js` |
| **The empty granary** (Grace) | Bring grain to three ports of one continent (Africa, Asia or the Americas); your three best ships count, most trips wins | Full holds, paid 45 % of the cost like emergency aid (`granary.pay`). Goal for everybody: half of what every grain ship in the world carries in one trip (`granary.goal` 0.5) | `granary.js` |
| **The sealed promise** (Max) | Seal, in %, how much better than last summer you will do; the highest promise **kept** wins | Bar: last summer's profit, or 5 % of net worth if higher (`promise.floor`); 0 to 500 % by steps of 5. What counts: every line of the books except buyouts and Trident prizes; buying or selling a ship is not in them | `promise.js` |
| **The missing crate** (Viktor) | First ship to search the right port | Three searches per company for the summer (`crate.tries`), each keeps the ship one day; each port is searched once, everyone sees which. A clue on 1 June then every 14 days, each splitting the possible ports about in two; the sixth (10 August) names the port. Never a seasonal or embargoed port | `crate.js` |
| **The makeover** (Augustin) | Buy one tired ship before 1 July; on 31 August: its value, plus what it earned (repairs already out), minus its price, per dollar of price | 85 % condition or more at the end (`makeover.need`). Augustin's five wrecks are the same for everyone, each gets its own; a June purchase at the broker under 60 % can be entered too | `makeover.js` |

- Why three searches: with a day's cost alone, computer companies searched every port they called at, and the crate was found in June, by
  luck, after one or two clues, in 6 summers of 7 (first summers, seeds 1 to 7, 2026-12-26). With three, waiting for a clue is worth
  something: found between 30 June and 26 July after three or four clues (seeds 1 to 6).
- Ties: the first to reach the figure (first sealed, first bought).
- **Rule 1, the granary**: if it is not full on 31 August nobody wins, and pirates stay around the three ports for a year
  (`state.sequels.pirates`, [09](09-sea-risks.md)). The window says so from 1 June. Full: +5 virtue for every helper.
- Grain contracts exist only once taken (`takeGrain`, `contract.charity.granary`): they are not emergency aid (no deed, no
  compass, no virtue per delivery).
- A dark cargo counts as a full hold for the countries and the flags (`dark.js` → `tridentUnload`).
- The crate, once found: hand it back (+8 virtue and 1 % of all companies' worth) or sell it (2 % and one star with the gang you
  choose, `grantStar` in `sim/mafia.js`; it also gives back a star a rival had taken). Sums fixed the day it is found.

## The prizes

`tenth(state)` = 10 % of what all living companies are worth together (`share`, at least 1 M$).

| Host | Prize |
|---|---|
| Leo | A new ship shown a year ahead (`yearShip`: never a tanker, never the one of an earlier year); if she is worth less than the tenth, the difference comes in cash with her |
| Petruța | A harbour in your name for good, among the ports holding your flags (`company.harbours`): you pay no port fee there, rivals pay you theirs (`game.arrive`, `portFeeK`), and that port's home bonus is added to yours ([03](03-home-ports.md), the one exception to one bonus per company; the card shows each port's bonus before you choose, and says when it would add nothing). Its company's ring and a trident pin mark it on everybody's map. Nobody else can win it while your company exists (`harbourOwner`) |
| Grace | The moral compass moves 20 points that evening: towards order (and +15 virtue) or towards chaos ([10](10-world-events.md)) |
| Max | The tenth, in cash |
| Viktor | +20 trust, or −20 trust for a rival (never under 30), or the next fine, detention or seizure wiped once (`favour.js` `spare`, read before the Mafia's own cover, [11](11-grey-black-trade.md)) |
| Augustin | An old cargo ship from his cellar that never wears (`wearK` 0) |

- Prize money goes to the books' `trident` line: not taxed, outside the shareholders' promise. Ships carrying `gift` are not counted by the
  shareholders' ship limit and the board never sells them (`pact.js` `pactShips`), for the company that won them only; they do count in large-fleet costs ([12](12-finance-bank.md)).
- From a company's fourth win (`record`), two prizes the same night: the host's, and another one of its choice.
- **Record « Le grand capitaine »** (`capitaine` in `sim/honours.js`, [15](15-victories-honours.md)): four tridents; winning more takes it. Its
  perk is that second prize, so losing the record does not lose it (`keeps`). It cannot be contested in the war room (no `PROOF`), reopened
  there or left as a guarantee (`SIZE_IDS`), nor pawned (its perk never stops, so the pawn would cost nothing).

## What several games share

- **A ship on loan** (`ship.lent = { by, until }`, `sim/trident/lent.js`): works for the company but is not hers. Worth nothing in the accounts
  (`shipValue`), left out of the fleet count, its costs, the shareholders' limit, records, forced sales and takeovers (`core.ownShips`); can't be
  sold, crew and equipment can't change. After `until` it takes nothing more (`heldWhy`) and leaves once its holds are empty.
- **A port that grows for good** (`state.trident.built = [{ port, by, year, draft, size, repair, terminals }]`): applied by `works.syncWorks`
  with the great works, so one game's ports never leak into another.
- **A point at sea**: [08](08-voyages-routing-ice.md), « Through a point at sea »; a game answers in its `passed(state, now, ship, spot)`.

## On screen

- **1 June**: the film (`tridentFilm` the first year, 43.1 s; `tridentYear` later, 21.5 s, the wheel stops on the game; one tenth slower than the
  original take, same pitch, owner's pick 2026-12-26), then the challenge
  window `challengeDialog`: rules in two lines, what you can do, the ranking. The film follows its song (`TRACKS.trident`,
  `tridentYear`, [../musique-suno.md](../musique-suno.md)); « Passer » skips it.
- **All summer**: an opportunity card (`challengeCard`), what is left to do in the important notifications (`challengeAlerts`), a line on the
  ship's page and the tick next to the destination (`shipChallenge`, `errandTick`), « Fouille du port » on the map.
- **On the map, all summer** (`ui/maptrident.js`, drawn with the port names): *Ten flags*, every company's pennant on its port, yours a bit
  bigger; *The crate*, a cross on searched ports and a « ? » crate on the possible ones once `FEW` (16) or fewer are left, sooner with « Les
  montrer sur la carte » in the window; *The granary*, a sack on the three ports, as full as the granary; *Ninety days*, a tick on the flag of
  the countries your ship has done. Nothing for the promise and the makeover. Hovering a port says it in words (`summerTip`). A mark takes
  the spot that covers the least (`placeMarks`): names move around it, and no name is lost because of it.
- **Won**: the special edition of « Le Perroquet bourré » (`specialEdition`), then the front page of the newspaper for 16 days.
- **15 September**: `tridentEvening` chains `tridentNight` (16.9 s: the host celebrates beside the winner, `ui/happyfaces.js`), the card, one
  `tridentPrize` per prize (10 s for every host; yours after `choiceCard` when there is a choice) and `tridentNext` (13.8 s). It plays whole
  whoever wins (owner's pick 2026-12-26). Grace's prize shows how the compass moves: the winner wins the maritime council over, row by row, and
  nobody votes (`council` in `ui/tridentcouncil.js`, asked by the owner 2026-12-26). One song holds the whole evening, « A Moment of Triumph » (`TRACKS.tridentNight`, `cueSong`): each film
  starts at its own second of it (`EVENING` in `ui/challenge.js`), and it loops only under a card. The crowd and the fireworks are sounds the
  films start (`EVENING` too, `playCue`), music on or off; « Passer » cuts them. No crowd for Viktor's favour; prize fireworks for Leo, Petruța and Max.
  Skipped or not, the card (`nightCard`) always comes: the ranking, then one line per prize that names who gains and who pays, « vous » when it
  is you, green when you gain, red when you are the one who pays (`prizeLine`).
- Scenes or animations off: no film, the windows and cards alone.
- The films' own words are bilingual inside their files (`tools/i18n-ignore.json`, `files`).

## Computer companies (`sim/trident/minds.js`)

Same rules, same clues, no date or sum that triggers anything by itself: each move is weighed by what it costs (days, a loss-making trip)
against the prize's worth × its odds (one in as many companies as are left).

- `tridentDay` (daily): choose the ship for the tour (fast, shallow, versatile holds), seal a promise read from last month's result with some
  daring or caution (a keen leader: closer to what it believes it can keep), tick flags and searches for ships at sea (three flags kept until
  August unless a rival's stands there; a keen leader keeps more, the younger the summer, since a flag planted early has all summer to fall).
- `tridentWreck` (the makeover): a find of June if there is one, else one of Augustin's five, drawn among those whose price **plus repair to
  the required condition** fits what the company allows itself for any used ship (`shipBudget`; a leader: `Expert.wreckMoney`), on a loan if
  needed. It is the month's ship purchase, not an extra one. Fleet full (pact or head-office costs): the least valuable ship makes room, if
  the restored wreck is worth more; a leader only trades a ship held for `K.swapDays`. No other ship is bought until she is restored
  (ordinary companies).
- `tridentStays` / `sellOwn`: a ship in the running (tour, wreck) is not sold by choice before 31 August; an empty till still can.
- `tridentMove` (a free ship in port, before looking for freight): search here, go and search when few ports are left, load grain, repair the
  wreck (on a loan if needed).
- The crate: a computer company waits for clues while the possible ports outnumber all the searches the companies still have (× its own
  patience, drawn each summer), then goes (`crateHunt`).
- `tridentLure`: dollars added to a voyage that **already pays** and helps the challenge. Used by the older AI (`ai.js`) and both kinds of
  leaders (`brains/base.js`, `brains/planner.js`). The promise counts too, for every company: a voyage that ends before 31 August is worth its
  share of what is still missing, so late August prefers the trips that come home in time.
- Prize choices: `aiPrize`, `aiSecond` in `prizes.js` (second prize: the one worth most to that company, cash at equal worth).

### Leaders go harder for the prizes that help their own victory (`sim/trident/aims.js`)

Owner's « yes please », 2026-12-26. Before, a prize was worth the same to everybody. A leader (`company.ai.leader`) now adds what tonight's prize
would bring to the victory it is after, in points of its own road (`closeness.js` `ROAD`), each point paid at `AIM.point` (2 %) of its worth or
its brain's own price if higher, more near the goal (`AIM.near`), at most `AIM.most` (a quarter) of its worth for one prize. A point it
already has is worth nothing, so nothing switches at a date or a sum. Ordinary companies have no such pull.

| Victory | What it goes for |
|---|---|
| Sole master | Leo's and Max's money (weigh twice a rival, pay a buyout); a little, Grace's virtue and Viktor's trust or doubt (the shareholders' vote) |
| Most respected | Grace's virtue and Viktor's trust while some is missing (the lower of the two counts most); money until office level 3 |
| Legend | Every trident, whoever the host, towards « Le grand capitaine »; the fourth much more. Nothing once it holds the record or five |
| Ghost fleet | Grace's compass towards chaos (in proportion to the blacklist), Viktor's wiped punishment, and the crate itself: sold, it brings a gang star |

`keen` (0 to 1: half for one point of road) is how much it plays to win. Where an ordinary company counts one chance in as many companies as
are left, a keen leader counts its chance against those who really want it too (players, other keen leaders), then reads the ranking as
the summer goes by: one more step is worth most when it takes the lead (`stepWorth`). In each game: *Ninety days* and *Ten flags*, voyages that
count weigh more, flags are held back; *the granary*, more trips with its three best ships (virtue counted once, grain on its way counted);
*the promise*, a figure closer to its limit; *the crate*, the search is worth more; *the makeover*, the best wreck instead of one at random.
On the night, `aiPrize` takes the choice that helps its road (`opt`).

- Still true for a keen leader: no loss-making voyage becomes good (`tridentLure`), and no money beyond what the company already allows itself.
- Looked at on five test games (third and sixth summers, 2026-12-26), same summers with the old and the new code, too few to measure balance:
  keen leaders make 3.6 grain trips instead of 1.6, keep 4.7 flags instead of 3.9 and still have some to plant in August. *Ninety days*
  hardly moves (5.3 countries instead of 5.2): Leo's prize already pulled everybody. *The crate* hardly moves either.
- **The granary's goal**, 1.2 trips of every grain ship at first, now 0.5 (owner's pick, 2026-12-26): with computer companies alone it ended
  between 6 and 59 % full in five test summers and nobody ever won; at 0.5 they fill it in two of the five, and a player's trips tip the others.
- **Not balance-tested.**

## Owner's design notes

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
- From the second year the June wheel stops on the game; the six lanterns name next year's host in September (2026-12-26).
- Measured before writing the rules (test saves and eight recorded games, no new run): a company makes about 23 deliveries in 92 days, 7 per
  ship; a ship's best three months cover 6 countries, 11 at most, about 25 possible; all companies together are worth 148 M$ in the
  third summer, 581 in the sixth, 3 198 in the tenth; four companies call at about 36 of the 66 ports in a summer (hence the day a search
  costs, and the three searches); summer profit beats the promise's bar 44 % of the time; second-hand ships earn 18 % of their price in three months.
