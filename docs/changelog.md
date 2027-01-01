# Changelog

What each release changes for players, newest first. Every release bundle adds its entry here, bug fixes
included (owner's rule, 2026-11-28). The same changes by part of the game, with what still stands today and the releases
before v0.010: [catalogue.md](catalogue.md).

## v0.117

The pages where companies are bought and victories are won become places you can look at, Sole Master can call investors, Respect is won with the navy and no longer
with the moral compass, and what characters say comes at the right moment. **Not balance-tested**: everything under « Rule changes »; no full game was played for them,
only the release's robots. **Not seen in Firefox yet**, except two games of the Trident.

### New: what you see and hear

- **The page to buy companies shows companies for sale.** One frame per rival: its quay, its head office, its ships, and a price tag hanging from its name. The net worth
  graph shows who is small enough to be bought (the sea) and who can buy you (the storm). Words before and after: 203 → about 152.
- **The offer window** shows the company you are after, what it costs, what you keep, and the ships to sell on as a shelf. Words: 343 → about 149.
- **Respect:** your medals hang over your harbour, and a toggle leaves only the ones you hold. In the last six months, the months held and the navy operations show in
  the frame. Words: 370 → 226.
- **The Legend:** the ten trophies stand on your quay, gold when you hold one, grey and filling up otherwise, with the logo of the rival who has it and the bonus under each. The
  three stunts are pictures. Words: 481 → 302.
- **The Shadow Fleet:** each country is its boss's back room, four paintings. He looks out of his window until you are family, then he sits down and welcomes you the way his
  country does. Each star lights the room, and only what the next star asks lies on his table. Your infamy is a wanted poster. Words: 516 → 357.
- **The Trident's summer window is a race.** For the nineteen games, one ship per company sails to the trident in the order of the ranking, with the days left
  written in the water. « Too late » shows in red on a ship that arrives after 31 August. Words, all games together: 4,128 → 3,256.
- **The Voyage page** shows the ship on her route and the same speed strip as in port, and says each thing once. Characters on screen: 648 → 494.
- **The signed promise to the shareholders** takes four lines and its gauge; the rest is on hover. Characters: 1,033 → 521.

### New: what characters say

- **A line comes at the right moment or not at all.** An advisor's or a rival's line that has waited 15 days is dropped; an advisor's stays in « Past advice ». A warning and
  Grace's aid are read again with today's figures. An advisor you replaced falls silent.
- **Rivals answer an attack you signed,** by the next day, three answers each. A secret attack that leaks is only remembered, as before.
- **Leo sees the film they will make about you,** and talks about ships in today's tech words: 41 lines. He no longer only talks about himself.
- **Viktor comments on your rising virtue,** Augustin has six greetings instead of three, Grace ends her calls for aid in three ways, and the lines of the trainings, of the trips
  and of Max Mako's price call are written again.

### Rule changes

- **Respect is won without the moral compass.** Before, its six months only counted with the compass at 75 or more. Now two navy operations must be won once the
  countdown has started, three cargoes each. An operation won stays won, even if the countdown starts again, and the two can also come after the six months. A game saved
  during its countdown keeps its days and the operations already won since it started. The navy no longer hands oil to a company at 95 of reputation or more, or in its
  countdown, unless its other ships cannot carry the three cargoes in time.
- **The Legend counts records only.** Two deeds or misdeeds no longer stand in for a record.
- **« Call the investors » replaces « Force a sale »** in the War room. Once a year, from the third year, for 5 % of your worth, investors stay 90 days: half your worth more
  counts in your size against a rival, and pays what you lack for one takeover. They are paid back the same day with its cash and the ships you sell on; the rest
  goes on your debt. They refuse an offer that would leave you owing them money and above your credit limit, and the window shows that debt before you sign. Nobody bought: they
  leave, and the 5 % is lost. Computer companies can call them too, and you are told the day one of them gets big enough to buy you. A forced sale still waiting in a saved
  game is cancelled, its money and its 10 virtue given back. Words of its page, in French: 191 → 137.
- **Slow sailing earns virtue for every mile,** at the speed that mile was sailed. Before, only the speed at arrival counted: full speed then 6 knots for the last
  hours paid the whole bonus. The Voyage page shows the virtue to come beside the strip.

### Bug fixes

- **Signing a bank loan was silent.** Cause: the sound was loaded, but nothing played it (v0.114 to v0.116). Guard: a check that every recorded sound has its file and is played
  somewhere.
- **Slowing down just before the port paid the whole virtue of a slow trip, and hurrying on the last day lost all of it.** Cause: only the speed at arrival was read. Guard: a check
  that sails three trips.
- **Advisors and rivals spoke of things one to eight weeks old.** Cause: a line waited for its turn with no limit.
- **« 1 attempt(s) »** is written properly everywhere, « 0 honour » too, and two French words left in the English promise of honours.

The first two checks are in `tests/qa-bugs.test.mjs`.

## v0.116

Goods whose price can go either way, a paid word from Max Mako or Viktor before you commit, a way to clean a ship of her embargo, captains who go and find
work, and ships that stop for the Trident without dropping their client. **Not balance-tested**: everything under « Rule changes »; no full game was played for
them, only the release's robots. **Not seen in Firefox yet**.

### New: what you see and hear

- **Each advisor appears for what they know best,** whichever advisor you picked. Petruța gives the Advanced crew training and Viktor the Elite one. Grace announces an
  emergency aid when one of your ships can reach it, and « Show me » opens its card. Leo presents the year's innovation at the ship show.
- **Seven new films.** Five trade wars (two beavers told to cut, stop, cut again, until they lose patience) and an uncertain winter (a polar bear with a button), and the
  dive on a wreck. They play small, without stopping the game.
- **☰ → Scenes, made again.** Three pictures say where films play: on the side, in the center, or none; below, one chip per film. A film opened big has a box, « Always
  play films here ». Lines before and after: 17 → 3 pictures, 13 chips and 2 lines.
- **A Warehouse tab on the ship** docked at your own warehouse, to load or to store. The Load key is navy, with the tonnes and the handling cost written on it. On the
  warehouse page, each good has a Load key per empty ship docked there.
- **The captain's window shows every answer,** the chosen one in navy, with what he would take today inside your limits and the better job one of them makes him leave.
- **The songs of the endings and of the credits play even with the music off.** With all the sound cut, they stay silent.
- **The whale road's window opens in the middle of the screen,** and the hurricane's at the bottom right. The map moves so that the point, the ship and the route stay
  visible beside it.
- **The family's moves in the War room** have one short line each, larger, and the whole sentence once picked. In French, « Appeler la famille » and « Douane achetée ».
- **About forty French sentences fit both captains,** the old one and the red-haired one.

### Rule changes

- **Unstable prices.** Five trade wars, one per family of goods (cars and trucks, machinery, manufactured goods, steel, timber), and an uncertain winter (liquefied gases,
  fertilizer, chemicals). While one lasts, the price of its goods moves three times more each day, up or down with the same odds. Buying opens a window first: the result if the price goes
  up or down, the risk of losing money, and the end date. A contract or a tender still pays its fixed price. A regular line asks you before buying such a good, and a captain
  never buys one alone.
- **Max Mako's price call,** before you buy a cargo: for 10 % of what is at stake, $10k at least, his price range is half as wide, and right about two times in three. He can't see an event that starts after the
  call.
- **Viktor Grom's call,** before you set sail with at least a 10 % chance of being stopped: will you be, and by whom. He is right 95 % of the time. His price is one crew
  point of that ship, 10 % of what the worst danger would cost, and 1 point off the moral compass. The captain at the helm is never taken. If the parcel is what gets you caught, a key throws it
  overboard.
- **A ship's embargo mark can be erased for good, once a year.** Get a dead ship's number of the same kind: have one of your ships broken up in Karachi or Chittagong, for her steel only, or
  send a ship to dive for two days on a wreck, yours or a rival's; the first to arrive takes the number. Then have it welded on in one of these two ports, in 48 hours, for the price
  of rewritten papers. A new embargo deal marks her again.
- **Captains find their own work.** With nothing to load, a captain sails empty to the port that has the most work for his ship, inside your limits. After a call he keeps looking, and leaves as soon
  as something pays. « Look for work » starts at 15 days (7 before) and goes up to 30. His trade limit has a sixth key, « no limit »; he still never borrows. A tanker starts with oil
  allowed, a chemical tanker with chemicals. A ship that already had a captain keeps her limits.
- **A ship on her way can stop for the Trident,** cargo aboard, then sail on to her client by herself: the missing crate, the great work, the same cargo for everyone, the briefcase. If that
  makes her late, only the usual late fee applies, and it is shown before you say yes. You can call it off at any time.
- **Ten flags: every delivery plants a flag.** A large box, already ticked, saves the flag for later when you untick it. **Two cities, one harbour: every delivery there is a vote,** with no box.
- **« Code of silence » smothers every good deed.** For six months, nothing good a company does raises the moral compass; before, only a reported shipper was stopped. Good deeds still count for
  everything else, and the navy or a council measure still raises it.
- **« Customs on the payroll » covers parcels as well as dark cargo.**
- **Losing ✮4 in a country takes two months off the family's running moves,** instead of stopping them all.

### Bug fixes

- **A captain waited and called while there was work for him.** Cause: he only sailed for a contract already on the board and still there when he arrived, and after a call he slept until
  « Resume ».
- **A ship held by pirates sailed on after a year without an answer, and paying the ransom then took the money for nothing, at each click.** Cause: she was held for 365 days, not until paid. Guard: she
  stays held until you pay, and a check replays it (`tests/qa-bugs.test.mjs`).
- **« Golden Sabre plays "Hit its business" against you. It loses… »** Cause: the attacker's sentence was reused for the target. It now says what **you** lose, and gives the date once.
- **« 0 day late: penalty of 0% », and money taken all the same.** It now says « A few hours late ».
- **Unpaid aid showed as a cargo at « $0 »** in the port's other cargoes. It now says « unpaid ».
- **The same delivery to a city was announced two days running,** when it was decided and when the ship sailed. Once is enough, unless the tonnage changed.
- **A dispute held the whole payment for a month without saying so.** The window now says it. Words before and after, in French: 18 → 24.
- **Two French letters in the English tender advice** (« 27 j »).
- **« Your size: ×NaN theirs » on the Sole Master page,** for a player who keeps watching after going bankrupt. Cause: no size was given for a bankrupt buyer. Guard: a check in
  `tests/qa-bugs.test.mjs`.
- **In Petruța's two games, a delivery whose box was not ticked counted for nothing,** and a dark cargo was described as an empty hold.
- **« Watch the film again » after the credits played it over the credits' song,** and an ending's song that was over started again when you came back to the window.

The checks above are in `tests/qa-bugs.test.mjs` for the War room sentence, the late hours and the double announcement.

## v0.115

Films with finer people and the captain you picked, a woman captain, crews that outlive their ship, a real prize for Grace's Trident, a granary that counts the
grain you sell, and advisors who add something each time they speak. **Not balance-tested**: the granary, the unpaid aid, the maritime council's contracts and
its confidential cargo, and the crews that stay (« Rule changes »); no full game was played for them. **Not seen in Firefox yet**, except the zoom of the map.

### New: what you see and hear

- **133 of the 147 event films are drawn again.** People have a real face, hair and clothes, and the things they hold are finer. No story, length or sound changes.
- **The films show the captain you picked,** the old one or the new one.
- **A red-haired woman captain** beside the old one, in four moods (jolly, fierce, angry, sleepy) and in the three portrait styles: on the new game screen, and
  during a game in the look panel. The old captain keeps his eight moods.
- **A goodbye film when a ship is sold and her crew stays:** the flag comes down, she sails off under her new owner's funnel and sounds her horn, her captain lifts
  his cap to her. It plays small, without stopping the game.
- **The window that sells a ship shows her a last time:** since when she was in the fleet, her voyages, what she brought in, and where her crew goes.
  Words before and after: 10 → 33.
- **The rival who wins the Trident brags on the evening's card,** with its portrait and one line of its own for each game: eighty lines. It speaks whether you took
  part or not; before, only when you had scored too.
- **The Prince, Lucía and Hector lose their pet words:** 87 lines written again. « My very dear friend » goes from 32 lines to 3, « querido » from 28 to 2. They speak
  to the red-haired captain as a woman.

### New: advisors who add something

- **74 of the 922 sentences of the five advisors are written again.** They name the record, the country or the step, and give the sum or the gap of the day. When a
  rival is far ahead, each advisor has a line of their own for the part of the victory that lags behind.
- **An advisor never names the ship to sell any more:** you pick. Petruța's step « Trade up to a bigger one » is done by any ship replaced by a bigger one, no longer
  the smallest only.
- **Do you still need your training wheels?** From the second year, the advisor asks once in January. Yes: a simple tip at once, then one a month for the months with
  nothing more useful to say. No: the beginner steps not done yet leave their road. A switch at the foot of the advisor's page takes the answer back.

### Rule changes

- **Crews outlive their ship.** A ship sold, taken by the bank, sold by the shareholders, sunk or blown up at the quay leaves her crew to the company, when they have
  learned something. They board by themselves a ship of the same kind whose crew has learned nothing yet, otherwise the next ship you get. On the same kind of
  ship they keep everything; on another kind, half their experience and one level of training less. « Fire them » (when you sell) and « Keep them on the bench »
  (when you buy or order) do otherwise. Computer players follow the same rule.
- **Grace's Trident prize opens a year of contracts from the maritime council,** on top of the moral compass, which stays as it was. In each port with a clean cargo for
  your ship, one contract paid 50 % more, with about 1 more trust and 1 more virtue on time, whatever your trust, one at a time. After three of them on time, one
  confidential cargo in the year: its name and weight are blacked out, it pays two thirds of what Max's bag would have been, and brings about 3 trust. Before, this prize was
  worth nothing in the first years.
- **The empty granary: buy grain, sell it in the three ports, the company that brings the most tonnes wins.** Every tonne you bought counts; grain on a contract
  belongs to the client and does not. All summer, the three ports pay a fixed price that covers the grain and the trip, nothing more; it is agreed when the ship leaves
  and shown before you buy. A trident stands beside the three cities in Set sail. Grace no longer hands out grain, and her window has nothing to order any more.
- **Emergency aid is a real contract from a humanitarian association, and it is not paid** (it paid 45 % of the trip). The aid is already gathered and waits only in ports
  that export those goods; the card says so. Carrying it from or to a country under embargo is allowed: no mark, no fine, and the card says that too. « Helping
  Hand » still gets the whole trip paid. Young corals for a grey reef follow the same rule. An aid already signed in a saved game keeps its price.

### Bug fixes

- **The map froze for up to one second at each zoom** in Firefox, with « Real-time night ». Cause: the glow of the city lights was painted again in one go each time a zoom came to
  rest. Guard: it is painted in the background while the map keeps the last lights, and `tools/speed.mjs` now zooms with the night on.
- **You could bring the most grain to the granary and lose.** Cause: only grain loaded with a button in Grace's window counted, in trips of the three best ships, and no
  screen said so. Guard: the ranking counts the tonnes sold, and two checks replay it (`tests/qa-bugs.test.mjs`).
- **Aid grain often waited in a port that buys grain.** Cause: the port was drawn at random. It is now drawn among those that export the goods.
- **Computer players counted aid to an embargoed country as embargo trade.** Cause: they looked at the port, not at the contract. The contract now decides.
- **Advisors told a company that already delivers on time to deliver on time,** when its trust slipped back only because a bonus was fading. They now advise a deed.
- **A thin line of background crossed necks and caps in the films** at some window sizes. Guard: each piece of a drawing now reaches the next one (`block`, `ui/bigfilm.js`).

### For those who read the code

- **[lore/](lore/README.md)** says who the characters are, how each one speaks and what the films tell. To read before writing a line or drawing a film.

## v0.114

Screens with fewer words, a fleet page that shows each ship on her route, a bank loan in one bar that you sign, crew training that takes time, and tidier
code. **Not balance-tested**: crew training and the bank loan (« Rule changes »); no full game was played for them, computer players included.
**Not seen in Firefox yet**, except the date tile's sound.

### New: less to read

- **Icons and short values instead of sentences** on contracts, opportunity cards, the crew page, second-hand ships and the shareholders' page. The whole
  sentence is on hover; every warning stays written. On the same save, characters before and after: contracts 1,655 → 884, crew 4,019 → 1,494, second-hand
  ships 962 → 517, shareholders 2,089 → 731, thirteen opportunity cards 2,397 → 1,912.
- **Repair and Refuel are back beside the ship's picture,** and where she is stands next to her type.
- **A logo for each of the 30 shippers,** on contracts and in Office → Reputation. The dot beside the name says if they pay well; the reason is on hover.
- **World news waits until your advisor has finished talking.** The answer to one of your clicks shows at once. A deal you can't afford comes without sound
  or flash.
- **The sea stands still while the game is paused,** and the reefs are a little paler.

### New: what you see and hear

- **The fleet page shows each ship on her route:** port left, port ahead, day of arrival, and the ship at the point she has reached. Next arrivals first,
  profit per day for each ship and for the fleet. The arrival turns red when the contract will be late.
- **On a ship's Contracts tab, the map draws in bold the contract under your pointer,** and its tags show the payment, not the margin. The best contract keeps
  its green tag.
- **The Broker and Office buttons are redrawn:** a ship in a bottle with a price tag, and your company's own building, which grows at each office level.
- **The advisor's page shows the whole portrait,** in the fine drawing of the style you picked.
- **The Trident's cards name the ports to deliver to, as buttons** that open the port: the empty granary, « Two cities, one harbour » and « The great work ».
- **Clearer words from the advisors:** 51 new congratulations that name what they are about, new lines for Grace in the summer of the granary, and a June cheer
  that says it is the promise to the shareholders you signed.
- **Thirteen real seagull cries,** never the same twice in a row, and fewer of them.
- **The date tile is heard at every speed.** It used to be heard at speed 1 only.
- More hidden names, with their voices.

### Rule changes

- **Crew training takes time.** The levels are now Basic, Advanced and Elite training (they were basic, experienced and veteran). Advanced takes 5 days, Elite
  10 more, in port or at sea, and the ship keeps working. The price is the same, paid at the start; the new level and its wage begin at the end. Computer
  players follow the same rule.
- **Heavy debt costs more.** While you owe more than 85 % of your credit limit, cargo loans included, the whole bank loan costs 3 points more a year. The bar
  shows it in orange, and a purchase that takes you there says it first. Every company and every lender, computer players and the shadow bank included.
- **Below zero, your free credit pays first,** at your loan's rate. The 20 % overdraft begins only once no credit is left.
- **The loan can repay itself on the 1st of the month** (off by default). It keeps 1, 2 or 3 months of costs, plus the money promised to the shareholders.
- **One bar to borrow or repay,** in Office → Money, instead of two rows of amounts. Borrowing is a credit contract that a fountain pen signs.

### Bug fixes

- **« All » on the bank loan took all the cash,** and the company was overdrawn at 20 % the next day while its credit stayed free. Cause: the bank only used the
  credit far below zero. Guard: the free credit pays from the first day below zero (`coverCash`, `sim/loan.js`).
- **A new ship could push the fleet's profit per day far too high.** Cause: ships followed for a few days counted. Guard: under 15 days a ship is left out, the
  limit under which the game already says it is too early to judge her.
- **In a first game, Petruța's gold frame could point at a poor cargo:** 2,982 $ in 23 days beside 81 k$ in 4. Cause: she took the safest shippers first,
  whatever they paid. Guard: the contract she frames earns at least half of the best one a day, and she frames nothing when none is worth it.
- **In a first game, a number was drawn cut in the top left corner** after the first delivery on time. Cause: it was meant for a bar not yet on screen. It now
  waits for the bar.
- **A city picked in Set sail stayed drawn on the map when Contracts opened,** as if it were pointed at.
- **A port clicked in the granary's window only flashed on the map hidden behind it.** Now the window closes and the port opens.
- **A granary filled in part was said to have « stayed empty ».** That word is kept for a granary where not one tonne arrived.
- **« The whole screen is open », at the end of the first game, was not true yet:** three victory medals and the Moral compass came later. They now come with the card.
- **Max cheered « First fight, first win! » when a rival had gone without you.** Guard: a step passed because of someone else gets no cheer.
- **On the advisor's page, the Anime and Sailor tattoo portraits were in big pixels.** Cause: a cut-out made for the small button was enlarged.
- **A few hidden names recognised you, then stayed silent.** Cause: a second sound was looked for in two languages when it has only one. Guard: a check now finds
  every sound that every hidden name asks for (`tests/qa-bugs.test.mjs`).

### For those who read the code

- **Tidier code:** the notices, the ship sheet and the panels are one file per subject, about sixty copies of small calculations are one of each, and
  [knobs.md](mechanics/knobs.md) lists every setting. Nothing changes on screen. New checks keep it that way ([code-health.md](code-health.md)).

## v0.113

A lighter game for small computers, a Moral compass that takes one small line and whose resting point can move for good, storms that really turn, and
worn tiles for young companies. **Not balance-tested**: the neutral point of the compass (« Rule changes »); no full game was played for it, and the
computer players do not take it into account yet. **Not seen in Firefox yet**, nor on a real small laptop, a real graphics card or a 144 Hz screen.

### New: a lighter game

- **60 pictures a second.** The game used to draw as many as the screen asks for. ☰ → Display → « Frames per second » follows the screen again if you
  prefer. The map slows down by itself when time is stopped or when a film or a window covers it, and wakes up as soon as you move it.
- **The title screen comes sooner, and the game freezes less.** On our test machine (no graphics card, good only to compare two versions) the first
  picture comes after 2.4 seconds instead of 3.7, and freezes take 1.9 seconds out of 12 instead of 4.7. Sea routes are searched ahead in the background,
  an open page only changes what changed, films begin without a jerk and give their memory back.

### New: what you see and hear

- **The Moral compass is one small line on the map.** The whole card opens when you point at it, and by itself for six seconds when the world changes
  stage. A click still says what moved it this month.
- **Storms turn with the clock.** A tropical storm goes round in 28 seconds at speed 1, 11 at speed 3 and 36 on pause; winter storms a quarter slower.
- **Worn tiles for money and date at office levels 1 to 3:** old yellowed paper, a cup ring or a folded corner here and there, a little less at each level.
  From level 4 they are clean, and all of them flip to new cards when you move in.
- **Buying plays a cash drawer that opens with a ding,** instead of the ship's bell of v0.112. The brass bell stays on the buttons and swings with it.
- **Leo's card in « Which victory are you aiming for? » only says « 5 records to hold at the same time ».** The rest is on his page and on the medal.

### Rule changes

- **The world remembers: the Moral compass has a neutral point that can move.** The compass still goes back by 1 point a month, but to its neutral point
  instead of always 60. Five major actions move that point by 5, for good, and it always stays between 45 and 65: a maritime council measure and a navy
  operation raise it; supplying the pirates and the shadow's yearly big job lower it; Grace's Trident prize moves it to the side you choose. Each one says
  it before you decide. A teal wedge shows the point on the compass, and the month's window lists the last six moves. In a saved game it starts at 60.
  At 60, the rules of the sea are the ordinary ones, as before.

### Bug fixes

- **Storms on the map hardly turned.** A turn took 1 min 45, longer than a storm stays on screen, not the minute announced in v0.104. Cause: the inside of
  the storm got ahead of the outside, then lost it again in a fade every 8 seconds. Guard: the turn is now counted from real seconds and the game's hours.
- **The game could freeze for a moment** when a ship left a port for the first time, when a film began, or when a long English text appeared. Cause: a whole
  ocean searched, a whole film's scenery painted or a sentence already in English translated again, all in one go. Guard: the rules of « A game that stays
  light » ([code-health.md](code-health.md)) and `tools/speed.mjs`, which compares two versions.

## v0.112

A game that no longer stops when something breaks, eighteen faults found by a new team of testers, a brass bell when you pay, a top ribbon on flipping
tiles, and fairer prices for two ships. **Not balance-tested**: the new ship prices and the drought's new prices (« Rule changes »); no full game was
played for them. **Not seen in Firefox yet**, except the Trident's film, nor on a real graphics card.

### New: a safety net

- **An error no longer stops the game.** The rest goes on, you get one message with a report to copy, and the save from before the trouble is kept.
  If errors come back on several days, time stops and a window offers to go back to that save.
- **A team that tries to break the game:** three robots that play whole games, press anything and damage saves, two testers who read and play, and a
  15-minute round of the robots at each release ([testing/qa.md](testing/qa.md)).

### New: what you see and hear

- **The buttons that spend money are navy again, with a small brass ship's bell and the sum in brass.** The bell rings two strikes once the money has
  gone. The cash register is kept for money coming in. The pale blue contract of v0.110 goes.
- **Money, date and the moral compass's number are on white tiles that flip,** like a departure board, with a clack as each tile lands.
- **What you owe has a bar.** Under your company's name, « borrowed » fills up to your credit limit and says what is left to borrow. It turns orange from
  85 % and red when the bank lends nothing more. A click opens Office → Money.
- **Seven sounds for seven crew skills,** when you place a point: a gunshot, a brush, a ratchet wrench, a creaking door, a crane, a purring cat, a pipe
  being lit.
- **« Margin » on the contract card,** instead of « you keep », and « Loss » in red when the voyage loses money.
- **A calmer speed strip:** about five virtue hearts at a time instead of sixteen, and greener water where slow steaming earns virtue.
- **Language and music on the title screen show both choices,** the running one in navy. The music button cuts the music only; it used to cut the sea and
  every sound too.

### Rule changes

- **Old tanker: 35 → 20 M$. LPG carrier: 58 → 45 M$.** They earned too little for their price. Used prices, resale value, repairs and insurance of these
  two models fall in the same proportion, in saved games too, so a company that owns some can borrow a little less. The ULCC keeps its price, and its
  card says why it costs less than the smaller VLCC: it enters fewer ports.
- **A drought raises more than grain:** coffee and cocoa by 10 to 20 %, fruit and meat by 5 to 15 %, grain by 15 to 35 % as before. One of its two city
  calls now asks for coffee and cocoa, or for fruit and meat. A drought already running in a saved game stays a grain one.
- **The two-year game is gone.** Nothing in the game was made to fit in it: a new game lasts 5 years, 10 years, or has no end. A saved two-year game still
  plays to its end.

### Bug fixes

Each fault marked ◆ has left a small automatic check behind, which fails on v0.111.

- **Opening the newspaper during the summer of the distress calls stopped the game for good,** and a save made that summer stopped again.
  Cause: the calls went into the news as an empty entry instead of a sentence. Guard: such saves are repaired when they load. ◆
- **The Trident's presentation in June lagged.** Cause: the map, hidden behind the film, was still being drawn at every picture. Guard: it waits for
  the end of the film.
- **In « Set sail », letting go of the speed strip sent the long list of ports back to its top.** Cause: the list was rebuilt at each change. Guard: it keeps
  its place, and the strip stays under your mouse.
- **Two players on one computer: when one went bankrupt, the other could lose their company from the screen.** A click on the company's name
  brings it back. ◆
- **« Contest a record » and « Sow doubt » did not really hold the leader's win.** They do while they last. ◆
- **Android's Back button could block every window that came after.** ◆
- **« Who has the painting? » stopped the game when the hidden ship's company went bankrupt.** ◆
- **Opportunity cards kept offering a ship already sold or laid up.** ◆
- **« Call the navy » did not always give the cargoes it showed,** after a sale the same day. ◆
- **A dispute showed its verdict a month early.** ◆
- **A damaged delivery did not say that trust goes down,** nor how much of the pay is kept back. ◆
- **Space, 1, 2 and 3 restarted time behind a film or a window.** ◆
- **The ship Augustin lends could pay for a War room move,** and stayed on the map after its company's bankruptcy. ◆
- **The port page showed the wrong pay for its contracts,** and did not say how many were not listed.
- **The speed set at the quay was lost by the save.** ◆
- **Films, guests and waiting windows followed you to the main menu.** ◆
- **Opening a damaged save file** is now refused in plain words, and the game you are in stays.
- **A tender heard in secret lost its public announcement after a reload.** ◆
- **Topping up a damaged cargo made the whole hold sound again.** ◆
- **French left in the English game** (a record's advantage, a gang's name), a dozen small texts, the date drawn over the market boxes at the
  largest interface size, and a page that could not start with one unreadable setting.
- **Half of a company's name could be a link to a city** in the news (« Navegação Santos », a company in trouble for sale). Cause: those companies were
  not on the list of names to leave whole.

## v0.111

Advisors with a real library behind them, rivals who speak up and remember, a captain who no longer refuses good cargoes, and the end of a
freeze on the first day of a quarter. **Not balance-tested**: no full game was played for the computers' new Trident habits, the crews' extra
experience or the captain's new limits. **Not seen in Firefox yet**, nor on a real graphics card.

### New: your advisor knows the whole game

- **A library of 41 subjects for each of the five advisors:** the facts, with the numbers of your own game, what this advisor thinks of it, and
  their own way to do it. It has its own tab on the advisor's page.
- **Key words you can click.** « Win », « reputation », « trust », « virtue » and others open their subject wherever an advisor says them.
- **One warning, then the way back.** Advisors watch 18 things (cash, debt, a worn ship, empty trips, late cargoes, a lost place…). Each fall gets one
  warning, with « Why? » and « Show me »; a second fall names its cause and opens the way back. After that the button only lights up.
- **They cheer you on,** at eleven moments: a level gained, 25 cargoes in a row on time, a lead over everyone, half of the road…
- **Never the same advice twice in a game.** With nothing new to say, they keep quiet.
- **Max says when takeovers can really start.** Before the June meeting he gives both dates, ships now or takeovers from the next July, and he no
  longer asks for takeover money while you have no attempt in hand.

### New: your rivals speak, and remember

- **Lucía, Amani, Hector and Zafir speak on seven more occasions:** they pass you in the ranking or you pass them, they take a golden deal, a
  special job or a used ship you had looked at, they sign a War room move against you, they win the Trident or you do, and they buy a ship.
- **They remember what happened between you:** offers, claims, records, places, War room moves, Tridents. It comes back months later in what they say, and the
  ranking page has a line « Between you » on each of their cards.
- **Three sentences per occasion and per rival, each said once per game.** Nothing in the first month, one rival a week at most, twenty days before the same
  one speaks again. Offers, claims and a rival close to winning still speak at once.

### New: the day a ship gets her captain

- **A film in the middle of the screen,** with time stopped, when a crew becomes seasoned enough to choose its own cargoes: the captain's cap for the first one, the
  wheel for the next, in turn. « Hand over the ship » opens the captain's limits. ☰ → Scenes → Captain at the helm turns it off.

### Rule changes

- **The captain at the helm follows the stages of the moral compass** (25, 40, 75, 90) and no longer its exact value. Between two stages the odds of pirates or of an
  embargo fine can drift a little without a call.
- **He asks before a new risk.** When a more dangerous stage, or papers rewritten since your order, is all that stops a cargo that pays, he calls at once with
  the odds. « Accept this risk » covers that risk alone, and he never asks for it twice.
- **When nothing pays, he says what he left on the quay:** the best cargo, what it would earn, and what stopped him.
- **« The empty granary »: proud crews.** Once the granary is full, every grain trip gives 30 days of experience to the crew that made it, trips already made
  included. This comes on top of the five points of virtue.
- **Computer companies play three summers of the Trident better.** They fill the granary together, each by the size of its grain ships, so it fills more often and
  its winner needs more trips. On Hard and Very hard they trade with the lent coaster's own cash box. In the makeover, a rival with a full fleet may
  take a wreck as one ship too many, as you can, and pays the shareholders for it.

### Bug fixes

- **The game could freeze on the first day of a quarter,** from the eighteenth month, for a player far behind with Max, Grace, Leo or Viktor. Cause: since
  v0.104 the advisor's « you are far behind » line was given the wrong information and stopped the whole game. Guard: none automatic yet; games of two and a half
  years with each of the five advisors were played for this release, past the date where v0.110 stops.
- **The captain at the helm refused many good cargoes and « Resume » changed nothing.** Cause: he compared the moral compass with the day of your
  order to the hundredth of a point, and it moves a little every day. Guard: he compares the announced stages.
- **French left in the English game:** the dividend letter, the collections, and a line of the ship's journal during a summer of the Trident.

## v0.110

New roads to victory (pirates against the navy, a war chest, the Legend's stunts), and an advisor's page that shows your chances of the day.
**Not balance-tested**: everything under « Rule changes ». No full game was played with these rules, except one between computers, without a
crash. **Not seen in Firefox yet** (the top ribbon was), nor on a real graphics card.

### New: the advisor's page is a sea chart

- **The road to your victory is a painted chart:** a buoy per step, your ship at the current one, the medal at the end. A click on a buoy opens its
  step.
- **« Your chances today »:** up to three things the game offers right now for that step (a contract, an opportunity, a ship for sale, a record within
  reach, a rival, a parcel), with the ship that can do it, what you gain and a button that takes you there.
- **Your advisor speaks first,** in a bubble that says what to do now, and a strip says what is still missing to win. A rival about to win and
  the tip of the month have their place under it, only when there is something to say.

### Rule changes

- **Pirates against the navy,** two jobs that pull the moral compass in opposite ways, 8 points each:
  - **Supply the pirates** (from the fourth star with a gang, once every 90 days): an empty general cargo or container ship takes weapons and fuel to
    one of the nine pirate seas. It pays 2 % of your company's worth (4 to 16 M$), then 20 % of every ransom paid there. For 45 days pirates
    attack 2.5 times more often in that sea, and spare your ships. The compass loses 8 points and your infamy gains 15. The navy finds the
    ship 7 to 25 % of the time, shown before you accept; a rival can pay to double the odds, and you may then throw the cargo overboard.
  - **The navy's call** (every 90 days, to the most respected company, from 75 of reputation): three cargoes in 60 days, at the usual freight price.
    With all three in, no more pirates in one sea, or no more gang in one port, for 180 days, and the compass gains 8 points. Refused, or without an
    answer for 15 days, the call goes to the next company. It costs nothing to refuse.
  - The last one wins: a new supply brings the pirates back, and the navy ends a supplied wave.
- **« Libérer un port » becomes « Appeler la marine »** in the War room: the same operation without waiting for the call, for 5 % of your worth, once a year. The
  four aid cargoes and the year without a gang are gone; one under way in a saved game goes on.
- **« La plus respectée »: the six months only count while the moral compass is at 75 or more.** Below, the count waits; it never starts again
  because of the compass.
- **« Seul maître à bord »: a war chest.** Once a year from the third year, a shipping company in trouble is for sale for 30 days, at half its value, in cash, and
  the first to pay gets it. It takes one of your takeover attempts, office level 3 and 10 virtue. It is broken up at once, and its whole
  value goes to a war chest that only pays for takeovers. The chest makes you bigger when you attack, never when a rival measures itself against you.
- **« Compagnie légendaire »: three stunts.** When your six months start, three of these four are drawn: eight of your ships in the same port, a ship in a port of
  each of the six seas on the same day, around the world without a canal, a quay fight won against a rival. The win now asks for the six months and
  the three stunts. A stunt done stays done. In a saved game whose six months have started, the stunts are drawn the next day.
- Computer companies play by all of this, and Max, Grace and Leo have a step for it.

### Changes

- **The four victory pages share one look, in the victory's colour.** On top, the medal's own material, large and moving: flag cloth, gold-veined
  marble, sea, drifting shadows (still with animations off). Under it, a strip of the War room's console with that victory's own tool, what is counted
  on that road and your place in the race; then the same race cards on the four pages. The full rules show when you point at the title.
- **The top ribbon turns on paper drums.** Money, date, news, promise and selected ship leave the black flip tiles for pale drums behind glass, and the
  Moral compass takes the same wheels and boxes. News that pays is on green paper, news that costs on red, the rest on cream. The
  time buttons are raised cream keys, the speed in use is navy.
- **New game: every portrait shows whole.** Your captain has eight moods again (proud, fierce, shady and tired are back, in the three styles), and a
  computer seat shows the four leaders side by side: click the one you want to play against, or keep « Random leader ».
- **Buying a ship: the buttons never scroll.** Buy, Order and the bids stay at the foot of the window, with the reason when one is greyed; only the
  information above them scrolls.
- **One look for each thing.** Every key that spends money is a contract on blue banknote paper with its sum, and a pen signs it; every window closes
  with the same red ✕; navy always means « what you chose »; good and bad points are green and red flags; the three tiers of the shareholders' promises
  have a calm, a swell and a storm above them; the speed of a ship is set on a strip of sea.
- **Selling a cargo shows the money you receive,** loan repaid, with the profit beside it.
- **One name for each thing:** « takeover » everywhere in English (no more « buyout »), Northern Sea Route, yard survey, credit limit, Shipyard tab and
  others. In French, « Boussole morale » becomes « Cap moral ». The pen and paper of the top bar is called « Cashograph » (« Trésographe » in French).
- **The help page is up to date:** films, scores, storms, the seven crew specialties, and a new part on the shareholders' pact, the ship show and
  the Trident.
- **« Le Juste » can be lost, and the game says so first:** on the Respect page, and before you pay for a fake certificate, rewritten papers or a
  gang's big job.
- **Advisors, better steps** for Grace (clean hands first, all the cheats to report, repel the pirates), Leo (tenders, two deeds for one record) and
  Viktor (the family's moves).
- **Music: a level's songs take turns.** From the second song of a level on, it plays in turn with the first instead of looping alone, and the turn is
  remembered from one session to the next. Other versions of the songs at levels 1 to 5, a new song for level 4 (« De port en port »), songs of their
  own for the shadow offices of levels 2 and 3, and two flamencos when « Seul maître à bord » is near. Three older songs leave the game.
- **More hidden names,** with their voices and their effect on the map.

### Bug fixes

- **The « War room » button of the « Seul maître à bord » page opened the room on another tool.** Cause: it was older than the tools and never chose one. Guard: one
  function draws and opens the buttons of the four pages.
- **A panel sliding away showed blank pictures.** Cause: the copy that slides out did not carry what the game had painted. Guard: the copy now takes
  the paintings.
- **Buy and Order could sit below the screen** with « Specifications » open. Cause: the whole window scrolled, buttons included. Guard: the foot of
  a window never scrolls.
- **Captains' portraits were cut on the new game screen** in small windows. Cause: under a certain size the comic style shows a close-up. Guard: a portrait you
  choose from is always drawn whole.
- **The refit estimate on a ship for sale was lower than the bill.** Cause: it left out the ship's defects. Guard: both use the same count.
- **Numbers that disagreed:** « next level at X » in the ranking didn't say it leaves out the honours counted beside it; a score or a victory's percentage could
  differ by one from one screen to another; the fuel gauge was red for a ship that fills up at departure. Cause: each screen rounded, or judged, on
  its own. Guard: the War room and the pages read the same percentage, and a score is always rounded down.

## v0.109

Thirteen more games for the Seven Seas Trident, and your tridents on show in the War room. **Not balance-tested**: the new games were
watched on a few computer summers while they were built, never over full games. **Not seen in Firefox yet**, nor on a real graphics
card.

### New: thirteen more games for the Seven Seas Trident

Every host now has three games, Augustin four, and a game only comes back once all of them have been played. In a saved game they join in
from the next 1 June; a summer already under way goes on as it was. A ship has to be entered before 1 July; until then you can
change her, but her count starts again.

- **Leo**
  - **The great race:** the same sailing ship lent to everybody, across an ocean and back in four legs. Three roads a leg, each with its length,
    current, storms and odds of fair wind shown. First home wins and keeps the ship. At a tie, the captain who took the least time to choose wins.
  - **The perfect streak:** one ship; every cargo delivered on time with three quarters of the hold full adds its miles. Late, too light or empty,
    and the streak starts again; your best one stays in the ranking.
- **Petruța**
  - **Two cities, one harbour:** delivering in one of two small towns is a vote for it, ten votes per company. On 31 August the town with the most
    votes grows for good, and whoever helped it most wins, with that port as the prize. Both towns order twice as much all summer.
  - **The great work:** nine pieces waiting in nine ports, to bring to one small port on deck beside your cargo. The farther they come from, the more
    points, and whoever has the most wins that port. If all nine arrive, the winner also chooses what it becomes, for good.
- **Grace**
  - **The call:** one rescue ship, nine calls from ships in bad weather. The first one there saves the crew (points) or takes the cargo (money, and the
    coastguard brings the crew home). Nobody ever drowns.
  - **The whale road:** two ships; passing within 100 miles of a pod is a sighting. Every Monday the map shows where each pod was just seen.
- **Max**
  - **The same cargo for everyone:** garden gnomes, ski boots or snow globes, the same load for every company. Twelve ports buy it, prices move every
    Monday, the best price wins and the money is yours.
  - **Strange partners:** the richest company with the poorest, and so on. The team whose profits beat last summer's most wins. Partners share
    their home-port bonuses, can pass each other contracts and can't strike each other in the War room until 31 August.
- **Viktor**
  - **The briefcase:** two ships; the first to call where it waits takes it, and every day at sea with it counts. Everybody sees where it is
    going, and a rival's ship waiting in port takes it on arrival.
  - **Who has the painting?** One of 24 ships carries it and doesn't know. Five clues shorten the list, three sealed names per company.
- **Augustin**
  - **The same bottle for everyone:** the same old coaster and the same cash box (500,000 $) for all. Whoever earns most with her wins; the money is yours,
    the ship goes back.
  - **The old lady still dances:** a ship over 15 years old; every contract delivered on time is worth her age in points.
  - **The bottle at sea:** three bottles thrown from your ships, carried by the real currents of the map. The one found farthest from where it was
    thrown wins.

What these games brought with them:

- **Detours at sea.** A ship can leave her route for a call, a pod or a bottle. The extra days, fuel and cost are shown before you say yes; if the
  tank is too low, the missing fuel is delivered at sea, in the same price.
- **Ships on loan.** They work for you but are not yours: they don't count in your worth, your fleet costs, the shareholders' limit, your records
  or a buyout, and can't be sold, refitted or given another crew.
- **Leo's cargo sailing ship,** kept by the winner of the race and never for sale anywhere: 5,000 tonnes, no fuel, 6 to 10 knots by the usual
  winds along her road, so the arrival date is known before leaving. New pixel art in both ship styles.
- **Computer companies play them all,** with the same rules and the same clues as you.

### Changes

- **Your tridents stand in the War room.** From your first one, a long console replaces the four chairs along the far wall, with one place
  per host and a bare base for each trident still to win. In the middle, a globe, until the record « Le grand capitaine » is yours and the
  great Trident takes its place. Point at a place to read the years and the games.
- **Grace's prize shows how the moral compass moves:** the winner convinces the maritime council, row by row.
- Ocean currents still don't change the speed of ordinary ships; only some of the Trident's games and the sailing ship feel them.

### Bug fixes

- **A Trident film could stay frozen on its first picture.** Cause: it follows its song, and waited for it even when the song could not jump to
  the right second. Guard: the film then follows its own clock.
- **The end of the sanctions was half in French in the English game,** in the news and the journal. Cause: after « For you: » the two sentences are
  translated one by one, and only the pair was known. Guard: the English screen check now also plays a saved game that passes through it.

## v0.108

A yearly event every company plays, the Seven Seas Trident, and one tool per victory in the War room. **Not balance-tested**: the
Trident, its games and prizes, the two new War room tools and the gang star that comes back faster. The summers were watched on a
few computer games while they were built, never over full games. **Not seen in Firefox yet**, nor on a real graphics card.

### New: the Seven Seas Trident

- **Every 1 June an advisor sets one game for the whole world.** Every company plays it until 31 August, computer companies too, and
  on 15 September the winner lifts the host's trident and takes a prize. Ignoring it costs nothing. In a saved game, the first one opens on the
  next 1 June. Six games, none comes back before all six were played:
  - **Ninety days around the world** (Leo): one ship, the most countries where it unloads.
  - **Ten flags** (Petruța): plant a flag when you deliver, ten at most; a rival who plants there takes yours down. The most still
    standing wins.
  - **The empty granary** (Grace): full holds of grain for three ports, paid 45 % of their cost. Everybody fills it together, the most trips by your
    three best ships wins. **If it is not full on 31 August, nobody wins and pirates stay around the three ports for a year**; the window
    says so from the first day.
  - **The sealed promise** (Max): seal before 10 June how much better than last summer you will do. The highest promise kept wins.
  - **The missing crate** (Viktor): a clue every two weeks, three searches per company, one day each. Whoever finds it sells it (money and a
    gang star) or hands it back (money and virtue).
  - **The makeover** (Augustin): buy a tired ship before 1 July and restore it. The best return on its price wins.
- **The prizes.** Leo: a new ship, shown a year ahead. Petruța: a port in your name for good, where you pay no fees, your rivals pay you
  theirs, and whose home bonus adds to yours. Grace: the moral compass moves 20 points the way you choose. Max: a tenth of what all
  companies are worth. Viktor: 20 points of trust for you, 20 less for a rival, or your next fine, detention or seizure
  wiped. Augustin: an old cargo ship that never
  wears. Prize money is not taxed, and a ship you win does not count in the shareholders' limit.
- **A tenth record, « Le grand capitaine »,** for the first company with four tridents; more tridents take it. From your fourth win
  on, you get two prizes the same night, even if you lose the record. The Legend still asks for five records, now out of ten.
- **On screen:** films in June and September with their own songs, the summer's game drawn on the map (flags, searched ports, how full the
  granary is, countries done), a card among the opportunities, a special edition of the newspaper, and a September card that says who
  gains and who pays.
- **Computer leaders go harder for the prizes that help their own victory.** They spend no more on it than they already
  allow themselves.

### Rule changes

- **War room: « Pour votre propre victoire », one tool per victory,** under the five moves, open to every player:
  - « Forcer une vente » moves there, same rules.
  - **« Libérer un port »**, for « La plus respectée »: pay the police of one of 15 gang ports outside the four embargoed countries, then
    bring 4 aid cargoes within 4 months, kept for you. All four in: up to about 20 virtue, and the gang is gone for a year, for everyone. One
    missing: your money is lost.
  - **« Rouvrir un record »**, for « Compagnie légendaire »: pick one of a rival's five size records, if you have done half of it. The first of the two
    companies to prove it again within 6 months keeps it. You leave one of your own size records as a guarantee, and neither counts for the
    Legend meanwhile. The four collections stay with the first to complete them.
  - « Coups de la famille », for « La flotte fantôme », move there from the shadow page, same rules and prices.
  - The two new tools cost 5 % of your company's value each, once a year, from office level 3, never on the blacklist. Computer
    leaders use them too, and Grace, Leo and Max suggest them once a year at most.
- **A gang star taken by a rival comes back after any two missions for that gang** (parcel, favour or dark job) instead of the whole
  ladder of five. Only for a star taken with « Faire tomber un contact »: lost by your own fault or paid in the War room, it still asks for the
  whole ladder. In a saved game, the missions already done count.

### Changes

- **The articles of « Le Perroquet bourré » are set in a sharper font,** Tinos, the free twin of Times New Roman.
- Two new icons, for « Libérer un port » and the family's moves.

### Bug fixes

- **« services 1/2 » stayed in French on the gang's card in the English game.** Cause: that counter was missing from the English texts.

## v0.107

Small films that no longer stop your game, something in every victory path for every player, a sixth War room move, and the
sea's currents on the map. **Not balance-tested**: every rule change below. The computer rivals played 48 games at Very hard, twice,
with most of these rules (first wins of the last set: respect 23, legend 19, shadow fleet 5, sole master 1; figures in
[balance/history.md](balance/history.md)); the forced sale and the two new straits were never played in a full game. **Known
weakness**: « La plus respectée » now wins most often between computers, and « Seul maître à bord » hardly ever. **Not seen in Firefox
yet**, nor on a real graphics card.

### Rule changes

- **High respect pays sooner.** Shippers pay 1 % more from 60 of reputation, 2 % from 70, 3 % from 80 and 5 % from 90 (only the
  last step before).
- **Respected companies push the moral compass toward order.** Each month it is under 60, every company off the blacklist lifts it by
  its reputation: nothing at 50, one point at 100. A dark job weighs as much as before.
- **The first parcel caught each year is light:** the fine is the parcel's pay ($500k at least) and 5 virtue. The next ones until
  1 January cost 3 times the pay and 15 virtue, as before. The offers say so before you accept.
- **« La flotte complète »** also takes 5 % off new ships, on top of yards that deliver 20 % sooner.
- **« Compagnie légendaire »:** two deeds or misdeeds you hold count as one more record, twice at most.
- **Reports of dishonest shippers start fresh every 1 January:** full value, then half, then a quarter.
- **A doubt is answered by deliveries.** After an official « Semer le doute », your next ten on-time contracts give back the trust it
  took, for every company. The War room, the victory page and your advisor say how many are left.
- **A clean buyer can win over a blacklisted company's shareholders.** Each point of your reputation above 50 cancels one point of
  its infamy in the vote. At the best offer: 42 % at 60 of reputation, 57 % at 70, still about 17 % at 50 or less.
- **« Forcer une vente », a sixth War room move,** from office level 3 and never while blacklisted. When a rival's shareholders would
  refuse you, take one of its ships at 5 times its value, in cash, and 10 virtue. The rival gets half the ship's value, the crew takes
  the rest and comes with the ship. Its shareholders get scared: 15 points on your next offer within a year for each 10 % of
  the fleet taken, 30 at most. One ship at a time, a fifth of a rival's fleet a year at most, never its last ship. The rival has a
  week to keep the ship by paying the crew its value; you then get your money back, not your virtue. If you are the target, time stops and
  a window opens, and a rival able to do it to you is announced before.

### Changes

- **Small films play on the side, without stopping the game.** A film that asks nothing plays above the ranking, then leaves by
  itself. Time slows to speed 1 while it plays, then takes your speed again. Click on it to stop time, ⤢ to see it large. Big events,
  losses, endings, parcels, dark jobs and everything that is part of a decision stay in the center, time stopped. ☰ → Scènes puts all
  the films back in the center if you prefer.
- **Crew points are harder to forget:** a gold strip « N points d'équipage à attribuer » on every tab of the ship's sheet, until you
  place them.
- **Ocean currents on the map,** thirty real ones; those of the monsoon turn round with the season. Threads of water, moving arrows or
  none, in the look panel. A picture only: they change no trip.
- **Computer rivals on Hard and Very hard play their victory better.** « Seul maître à bord » saves for a buyout, waits for its best
  offer and sells ships to pay for the last rival. « La plus respectée » carries a few parcels while it is small and gives up dirty cargoes only
  once it can afford to. All of them race a Legend for its records, and keep money for the repairs of their first ship.
- **The hushing face is gone** from the whole game; it was hard to read at a small size. A crossed-out speech bubble, an envelope and a clipboard
  take its place.

### Bug fixes

- **Ships to and from Jakarta went around Sumatra or Java the long way, and ships from Busan to Yokohama went around Kyushu.** Cause: the
  Sunda and Kanmon Straits were narrower than a cell of the routing grid, so both were closed by accident. One cell is open for
  each: 224 of the 4,290 trips get shorter, none longer (Jakarta–Luanda 6,838 miles instead of 7,847, Busan–Yokohama 653 instead of 857).
  Ships already at sea in a saved game keep their old road.
- **The « La plus respectée » rival on Hard and Very hard put none of its profit into its victory** (announced in v0.105). Cause: it
  inherited an old method of the same name, which returned zero.
- **A company that kept reporting shippers never got the full value of a report back.** Cause: the count ran over the last 365 days, so each
  new report pushed the next full one away. It now follows the calendar year.
- **A computer rival on Hard or Very hard that lost its only ship could stay without one for years.** Cause: it kept $3M aside before any purchase. It now
  puts all its cash into the next ship.
- **War room: after « Lancer » with the game paused, the buttons still answered with the old choice.** Cause: the sheet waited for the next
  redraw. It is now redrawn at once.

## v0.106

A small release for the curious: more hidden names. No rule, number or saved game changes. **Not seen in Firefox yet**, nor on a
real graphics card.

### Changes

- **Hidden names:** ten more are recognised, and 31 more effects follow a ship on the map. Some ships now move in their own way;
  only the picture does, the position and the speed stay the same.
- **The people of the port have a word to say:** 33 lines in French and in English when you give one of these names to a ship or to
  its captain, five of them for a ship and a captain who belong together.

## v0.105

The whole game's look on one panel, a sea comic for the faces, trade on credit that obeys the shareholders, a Mafia that
covers your first slip, and new computer rivals for Hard and Very hard. **Not balance-tested**: the three brakes on trade, the
price of a low reputation, the Mafia's cover and the new rivals. Trial versions were played by computers (figures in
[balance/history.md](balance/history.md)); the rules as they are here, all together, were not. The new rivals' eight long practice
games were played before their last correction and before the Mafia's cover. **Known weakness**: the new rival who goes for « La plus
respectée » puts none of its profit into that victory, a mistake in its code, so it is no real contender for it on Hard and Very
hard; the fix comes next. **Not seen in Firefox yet**: this version's new screens, films and faces.

### Rule changes

- **One credit limit for the bank and for goods.** What you owe the bank and what you owe on cargoes now share your credit limit.
  Cargo loans had a limit of their own on top: half your assets, and at least $3M.
- **A fee for short loans on goods:** 4 % of the loan if you pay it back at once, one point less every 5 days, nothing after 20
  days. Undoing a purchase in the loading port costs no fee. The loans already running in your saved games have none.
- **Prices remember what you did.** The mark a purchase or a sale leaves on a port's price is twice as deep and fades over 60
  days (12 before). The price of the trade itself does not change.
- **A low reputation costs honest trade.** Under 40, buyers pay 5 % less for each 10 points missing, on goods bought and sold in
  ports without an embargo. Contracts, embargo trade, dubious lots and buy-backs lose nothing.
- **Your silver stars make up for it:** each star held with a gang, all cities added up, counts as 3 points of reputation, because
  the gangs' shell companies sign the papers in your place.
- **The Mafia hushes up your first catch.** From your first star with any gang, once per game, the first parcel or dark cargo found
  costs you the goods only: no fine, no virtue lost, the ship goes free. In return you owe a gang one job within 90 days, or the
  bill comes. Embargo fines and VIP passengers are never covered. Every search risk says so beforehand.
- **Goods you have not sold yet count at the price you paid,** in every account: your results, the profit tax, the shareholders'
  monthly cut and the letters. Buying a cargo no longer reads as a loss. Saved games are converted when you load them.
- **Hard has new rivals, and there is a fourth level, « Très difficile ».** They look past the next port, keep one purse for goods,
  ships and debt, and put part of each month's profit into their victory. On Hard they get it wrong one time in five, on Very hard
  never. Easy and Normal keep the rivals they had. A game already running on Hard goes on with the new ones.

### Changes

- **« L'apparence du jeu »:** every choice of look on one side panel, as pictures, with the map changing beside it (☰ →
  Affichage → « Changer l'apparence du jeu »). Five ready-made looks in one click, then the map, the sea, the ships, the faces and
  the small touches one by one. Petruța tells you about it the first time one of your ships is at sea.
- **Your captain, your colour and your emblem can be changed during a game,** in the same panel.
- **New faces:** a seafaring comic, now the one you start with, and old sailor tattoos. The 1990s anime stays as a choice, in fine
  or chunky pixels; if you had picked a setting for the portraits, you keep the anime.
- **Your reputation at a glance:** two named bars in the top bar, trust and virtue, and a gold star with your reputation that stops
  at the end of the shorter one. Point at them to see what each one changes today, what moved it this month and what it costs or pays.
- **Reasons shown:** a move of trust or virtue gives its cause, the quarterly letter says what virtue brought or cost in dollars,
  and the deeds page says « 0 sur 5 nécessaires, 9 au choix ».
- **Discreet offers have a tab of their own,** opened by a button beside the informant. Eight kinds of parcels at their real size,
  and a hatch to hide them on board. The picture never tells what is inside.
- **The parcel you accept is the one you see in the films,** at its real size: the five offers, the five handovers and the three
  customs films. A new film for the catch the Mafia hushes up.
- **The purchase window tells the whole cost of a loan:** interest and fee for the trip, the result once the loan is paid, what
  recent trades did to both prices, and the credit you use.
- **War room, the same room, a bit fancier:** ten painted versions, a live table with the ships at sea and a radar, a pair of
  scales, a typewriter and a padlock for your defences, a push button to launch.
- **The news in the top bar always keep their room.** The pen that draws your cash is now off at the start; if you had used its
  switch, your choice is kept. Switched on, its paper rolls up when the news need the space.
- **The tiles of the top bar sound like a real station board,** and far less often. A big sum waits for its own sound (the cash
  register, a horn, the pump), then the tiles turn.
- **Ships in side view** are the new 3D models too: their own livery, the company on the funnel, empty ships riding high.
- **Hidden names:** their effects on the map are redrawn to fit the new ships, and twelve more names have one.
- **Embargo:** the window says « amende minimum » above the figure, with the details when you point at it.
- **Buyout attempts:** clearer words. They are handed over when the next promise is signed (same rule).

### Bug fixes

- **A click on a port's name in the purchase window did nothing.** It works now.
- **The shadow lender's warning stayed hidden** (parcels still to deliver before the date). Cause: it only showed when bank debt
  was above 85 % of the limit. It now always shows in its last 45 days.
- **The buyout window warned about a finance hub's fine for the wrong offer.** The warning now follows the offer you chose.
- **A dark figure on a dark tile** in the promise card, and French words left in the English game.
- **A selected ship's fuel in the top bar was written the French way in the English game** (« 1 248 t »). Cause: that tile is not
  translated by itself. It now goes through the translation, like its hover text.
- **The effects of hidden names floated beside the ships,** in bigger pixels. Cause: they were drawn for the old ship pictures.

## v0.104

New faces, ten repainted offices, a compass for the world's morals, and five rule changes so that « La plus respectée » stops
taking nearly every win. **Not balance-tested**: the five rule changes. On v0.103, respect took 47 of the 48 wins in 59 computer
games; with a first version of these changes, 12 games gave respect 6, legend 3, nobody 3. The rules as built here were not
replayed. The refrigerated ship's working cranes were not measured either. **Not checked on this version**: a real graphics card,
touch screens; the new songs and sounds were measured, not listened to.

### Rule changes

- **« Compagnie légendaire »:** an inquiry on one of your records stops the countdown only if it leaves you fewer than five safe
  record places. A sixth record now protects you.
- **« La plus respectée »:** denouncing shippers wears out. Each new time within a year counts half of the one before (+2, +1,
  +0.5…), for your virtue and for the moral compass. The payment window says what this one is worth.
- **« La flotte fantôme »:** a catch by customs at ✮3 clears your missions toward ✮4 but leaves the star. « Faire tomber un
  contact » works only on a company at ✮4 in all four countries, and once per country.
- **« Seul maître à bord »:** weighing twice your target is enough to make an offer (2.5 times before), and the buyout attempts
  your shareholders grant stay until you use them (they were lost in June).
- **Infamy counts up to 100** in the shareholders' vote, for the target and for the buyer. It had no ceiling, so a shadow company
  could never be bought.
- **The refrigerated ship's cranes work:** faster calls in small ports without their own (Abidjan, Mombasa, Tema, Auckland: 40 h
  instead of 56 h for a full hold).

### Changes

- **New faces,** in the style of 1990s anime, for the four leaders, the five advisors, the ship broker and your captain. ☰ →
  Affichage → Portraits: fine or chunky pixels. The captain has four moods (happy, angry, sleepy, scared) and wears your emblem on
  his cap; a game saved with another mood shows the nearest one.
- **The office is repainted in depth:** ten rooms, one per level and one per level on the blacklist, with a view that moves behind
  the window. On the blacklist, levels 2 and 3 are rooms of their own.
- **The order of the seas becomes the moral compass** (« Boussole morale »): a band that turns behind glass, with a needle on
  today's value and both stars at their place. Black tiles give the exact figure and say what just moved it. Same rules, new name
  everywhere.
- **The top bar is a white ribbon about time:** money, date, world news, promise and time buttons on black flip tiles that click
  when they turn. A pen draws your cash on moving paper while arrivals, deliveries and the end of world events ride toward it (☰ →
  Affichage switches it off).
- **Yard colours:** a new ship can be painted in the colours of its yard, three sets for each of the nine yards, picked under its
  picture when you order. Free, looks only.
- **Ships look their age:** 19 models get an older look (built until 2013) and a newer one (from 2019); the coaster, the
  multi-purpose ship and the old cargo ship have four each. Your ships keep the look they had.
- **Ships built from 2028 keep their model's own hull colour.** They all shared one pale hull.
- **Screens in harmony:** the sunset of the opening film stays behind the title, new game, load and end screens; what you can press
  looks raised, what is chosen lies flat; the ship's picture takes the full width of its page; the side panel goes dark in dark
  mode; one kind of section title. The opportunities fold while « Là où vous en étiez » is open.
- **Advisors say the next right move first,** then why, in about 15 words. Max chooses his prey before he promises buyouts, Leo
  starts with the collections, Grace answers aid calls. They say « pay cash » while freight falls and « buy nothing » below zero.
  New lines: the day the cash goes below zero, and the day you leave your advisor's road.
- **Petruța talks on her first-game cards:** the words write themselves, her mouth follows and a telegraph taps along, as for the
  advisors, the computer leaders and the monthly letter. Two rising notes open each speech.
- **Films:** a new office level is a film in your real office (the lift, the dark room, the lamps, the mug); Grace hangs on the wall
  of the maritime council; the pirate flag has real folds; « Ni foi ni loi » and « Au soleil couchant » follow their songs more
  closely.
- **Four songs:** « The Brother's Oath » (fourth star in Russia), « Ceremonial Resolve » (Iran) and « Dawn Call » (Venezuela),
  each film cut on its song; « The Ring and the Star » when you take a dark job, at most once a year with the same gang. They join the
  jukebox.
- **A sail unfurls** when Set sail opens on a city you chose elsewhere (the map, a purchase, « Y aller »…).
- **Map:** storms glide instead of jumping every hour, their clouds visibly turn (about once a minute for a hurricane); the coral
  reefs are calm patches under the water instead of small coloured corals; the map turns half as white while a waiting ship's
  contracts show.

### Bug fixes

- **A company with its cash below zero could not send out a ship that already had its fuel.** Cause: the departure card compared a
  bill of $0 with a cash below zero. One test now (`fuelTooDear`): nothing to buy, nothing blocked. Same correction in the purchase
  window.
- **An opportunity place stayed taken with no card,** for up to 35 days, once a ship carried a reef's young corals. Cause: the card
  and the count had two different tests. They share one (`reefOpen`).
- **The ship your shareholders are selling could still take a black job.** It is now refused, as for contracts.
- **The embargo warning could be skipped** for a later cargo of the same ship. Cause: your answer was kept per ship. It is now kept
  per cargo.
- **Aid delivered on time counted as if nobody came** when a disaster and a reef called the same day at the same port. Cause: both
  calls were found by port and date only. Each contract now finds its own call.
- **A thin dark line crossed the whole map.** Cause: a storm's forecast path passing the edge of the world map continued on the
  other side. Each point now stays next to the one before (rule in [conventions.md](conventions.md)).
- **Zooming out froze the map for half a second.** Cause: the map tiles were painted on the graphics card, and the game waited for
  it. The processor paints them, in the background.
- **On pause, storms and ships stepped back** to the start of the hour. They now stay where they are drawn.
- **Sounds cut into each other when a character spoke.** The box now waits for the sound before it to end.
- **The film of a sinking ship built from 2028 showed the old hull,** and the bow of such a ship stayed grey in the yard hall until
  delivery. The electric car carrier's company band was black seen from the bow.

## v0.103

The coral reefs come back and matter, the storms are seen from space, a new « Pixel HD » map, a control panel for the side bar,
a real newspaper, and a dry dock for your ships. **Not balance-tested**: the reefs. The price of replanting ($4M), its virtue
and how often the world hurts a reef are first guesses. **Not seen in Firefox yet**: the reefs, the newspaper, the dry dock, the
option pictures and the films. The new storms were not timed on a real graphics card; on a computer that is too slow, or has
none, the clouds from before come back by themselves.

### Changes

- **Six coral reefs on the map:** Red Sea, Great Barrier Reef, Bahamas, Mayan reef, Maldives, Coral Triangle. Clear lagoons with
  coral and a few atolls, a green reserve flag on each once you zoom in.
  - **Ships deeper than 12 m go around by themselves,** except in the Red Sea, where there is no other way. The departure box
    says how many extra miles, already counted in the days and the fuel. Ships of 12 m or less keep their routes.
  - **An oil spill on a reef** costs what it costs on a fragile coast (clean-up × 3, 30 virtue) and leaves the reef grey for two
    years. The contract and the departure box say so before you commit.
  - **About every three years the world hurts one,** a heat wave or a foreign tanker. Nobody is punished.
  - **Replant it:** the first company to do so gains virtue and the reef has its colours back in six months. Pay $4M (+8), or
    carry young corals to the port next to it (+6). An opportunity card says so for 35 days; after that, click the grey flag.
- **Fragile-coast ports** share the reefs' green and coral: one sign for nature to protect.
- **Storms seen from space:** clouds that turn slowly round a dark eye, over a darker sea, with white lightning. A storm gathers
  and tears apart instead of popping in and out.
- **New map style « Pixel HD »** (☰ → Affichage → Style de carte): Pixel fin, drawn twice as fine.
- **The side bar is a control panel:** riveted steel, seven push buttons that light up while their page is open (Alertes also
  while an alert waits), your advisor's face on theirs, and the music switch, moved from the top bar (key M still works). Eight
  lamps around each victory medal show your progress. Three new clicks.
- **The newspaper opens from the 📰 of the top bar;** its button on the side is gone.
- **« Le Perroquet bourré » is a classical daily, in colour:** one big headline with its picture and what it means for you, then
  three columns of short lines, rivals (with their portraits), markets, in brief. The whole sentence is on hover, and all the news
  unfolds at the foot of the page.
- **Shipyard tab:** the first time you open it during a call, your ship glides into the dry dock, the gate closes and the water
  drains down to the red hull. Workers and sparks only while the yard works on it.
- **Painted moving scenes** for the ten pieces of equipment and the six build options of a new ship, which are now cards you
  tick. No price, effect or delay changes.
- **Fourth star in North Korea:** its own song, « The Solemn Vow », with the film cut on its beats. It joins the jukebox.
- **The gang of Puerto La Cruz** is now « la Cofradía del Jaguar », after its emblem.
- **Films redrawn after the owner's look:** three endings follow their song. « On chantera votre nom »: a violin, and three
  memories in the smoke. « Ni foi ni loi »: the banker under his desk, the toast in the bar, the black flag. « Au soleil
  couchant »: the crowd round the chests, then a party on the quay until morning. Four new pirates at the pirates' party, and
  maps and portraits on the walls of the maritime council.
- **Docs:** [catalogue.md](catalogue.md) covers every release up to this one.

### Bug fixes

- **A ship could be in force 8 wind outside the storm drawn on the map.** Cause: a storm was drawn as a circle, and the map
  stretches east and west away from the equator (1.5 times at 49°). It is now drawn as wide as the zone where its wind blows.
- **On the pixel maps the pirates' dark water looked like a mesh.** Cause: its fade was made of opaque dark dots on a bright sea.
  It now goes down in see-through steps.
- **The newspaper led with events that were over.** Cause: it kept every event of the last 90 days. Only what is still going on
  leads the page now, and a storm warning goes once the port has reopened.
- **The words on a port's status tags were hard to read in dark mode.** They now take a light colour.
- **In the storm film the ship bent like rubber.** Cause: its columns slid up and down one by one. It now tilts in one block, in
  the sinking and in the pirates' wave too.
- **At the maritime council the delegates looked like they were standing.** They now sit at a table at chest height.

## v0.102

A small Christmas update.

### Changes

- **Santa answers:** click on him or his reindeer on the map.

## v0.101

The map comes alive (moving sea, real ship models, dark water for the pirates), every event film is redrawn, the boat show
opens on the ship of the year, and choices have a memory: cities nobody helped, customs officers, shareholders.
**Not balance-tested**: the follow-ups to opportunities, the new customs bribe, the ship the shareholders' board sells, the
computer players' new use of the War room, and the easier first hour. Their numbers are first guesses. **Not seen in Firefox
yet**: the redrawn films, the ship at its quay, the boat show, the players' portraits and the ships on the map. About thirty
redrawn films still wait for the owner's last look.

### Changes

- **Opportunities have consequences.** Nobody answers a city: its call comes back once, 10 to 20 days later. Nobody answers
  twice: an unfilled order closes the steel mill, refinery or warehouse for 2 years (told 30 days ahead, signed contracts are
  honoured), and the shortage can reach the whole world; an unanswered aid call brings pirates within 100 nm of the port for up
  to a year (about 5 % risk each time a ship enters or leaves), then in the whole region after 6 months. The port's page keeps
  the one order, or the one aid cargo, that puts things right. Answer, and the story goes on with an offer kept for you for 14
  days. At most 3 closures and 2 pirate ports at once, never a company's home port. No trust or virtue is lost for not
  answering.
- **The customs bribe follows the world, and the officer remembers.** Three envelopes (20, 35 or 65 % of the fine). The chance
  depends on the country, the order of the seas, the council and your stars with the city's gang, always between 5 and 90 %, and
  the window says why. Accepted: that port searches your ships half as often for a year, and the next price is 25 % higher.
  Refused: nobody there takes your money for a year.
- **Shareholders take a ship for a broken promise.** Promise broken, not made good, and more ships than the limit on the day of
  the meeting: the board sells one ship and keeps the price. You name the ship; without an answer it is the last one bought. It
  finishes its delivery first. Told when you sign, in the board's letters and in the important notifications, with the three ways
  out.
- **War room:** computer players use a move when it stops something, not at a fixed percentage, and no longer pay for one that a
  defence would block. Your advisor says when a rival is worth stopping, when it is too early, and what you can pay with without
  hurting your own victory.
- **An easier first hour,** after a playtest by a newcomer: you choose your goal after the first month (it was mid-July); buying
  goods keeps the money for the voyage aside (« Max, voyage payé »); the embargo question and the pirates come before you pay for
  the goods; first contracts of a guided game are paid without trouble; the guide never points at a losing contract; the second
  ship opens one thing at a time; repairs are advised only where the yard can do them, elsewhere the nearest yard is named; a
  ship short of fuel money gets « Ralentir à N nœuds ».
- **The sea moves on the map.** ☰ → Affichage → Mer: Eau vivante (default), Rouleaux, À la plume, or Petites vagues (the old
  one), and surf on the coasts, on or off. It is rough only around real storms. On a computer without a graphics card, or
  with one that is too slow, Eau vivante gives way to Rouleaux and there is no surf.
- **Ships on the map are real models:** the 22 types and their future generations, in their livery, high and red-bellied when
  empty, a soft light in the company's colour under the hull, a wake that grows with speed. They gain detail as you zoom in.
- **Pirate zones:** dark, rough water that fades into the sea, under a waving black flag; blood red during a wave of piracy.
  Zones and risks are the same.
- **Santa is on his way:** from 23 to 25 December (your computer's calendar), his sled flies over the land where it is night.
- **Two more map options:** country names (off at the start) and seasons (on at the start). The style called Saisons is now
  « Carte marine ».
- **Every event film is redrawn** as a big picture: about 45 more events tell a new, clearer story. Five ways to be offered a
  discreet parcel and five handovers, one boss and one emblem per gang, a different fourth-star rite in each country, a pirate
  wave with the pirates surfing it, three films for the maritime council.
- **The boat show opens on the ship of the year:** unveiled in a hall in the western ports, sailing into the harbour at dawn in
  the eastern ones. Four curtains take turns, one a year, each with its own top of the screen.
- **You are the old captain:** eight moods to pick on the new game screen, seen in the ranking and the War room, with your emblem
  on his cap and your colour around him.
- **A ship keeps its size and its picture in port,** now at the quay of the port it is in; the cranes work only while it loads or
  unloads.
- **Petruța's portrait** is redrawn.
- **Virtue and trust on the cards:** 💚 and 🤝 sit beside the word on every contract and opportunity that gives some, and oil
  contracts show a broken green heart. Opportunities out of reach are greyed, the reason stays sharp.
- **Docs:** every change to the game sorted by part, up to v0.100, in [catalogue.md](catalogue.md).

### Bug fixes

- **In dark mode the side panels lost their width** and the brass handle sat at the far left of the screen. Cause: the night
  sheet cut CSS rules with more than two levels of brackets, 39 rules in all. Guard: `tools/code-check.mjs` compares the day and
  night sheets, property by property.
- **In dark mode the black outlines of icons turned pale** and the shadow medal's dagger went grey. Cause: the icon font was
  recoloured at night. It no longer is; eight almost black icons get a thin light edge instead.
- **The shareholders' promise was unreadable in dark mode.** Cause: its colours sit in local variables the night sheet leaves
  alone. They now have night values, in all three states.
- **Contracts that raise your virtue often didn't say so** (42 of 86 did on a test save). Cause: since v0.100 it was one reason
  among three at most, dropped when others came first. That line now always shows, and pushes nothing else out.
- **A postponed payment said « encaissé »** although no money had come in. It now says the invoice is still to come, in the
  letters too.
- **The cranes of the heavy-lift ship were cut off** at the top of its picture. The ship is drawn a little smaller to fit.
- **The first misdeed landed in mid-air** in its film. Cause: its table was only drawn once a misdeed was held.
- **A film could freeze on its first picture** (dock strike). Cause: a clock a few milliseconds early gave a negative time. Guard:
  the big films never paint one.
- **The map stopped for a moment when many ships were first drawn** (about 0.4 s with 100 ships). Their pictures are now painted
  in the background.
- **Small texts:** worn engines are named in the alerts, a late contract says how many trust points it costs, the Panama drought
  is clearer, the letter Ł shows on hulls, « machines » is no longer "engine" in the English trading tab, and three texts that
  stayed in French are translated.

## v0.100

Big enough to be a renewal of the game, so the number jumps from v0.061 to v0.100 (owner, 2026-12-22; first published the
same day as v0.062).

A calmer first game that opens step by step, clear cards and letters, fewer tabs, a new world map with a dark mode, big
event films, portraits that talk, and leaders who play in character. **Not balance-tested**: the shareholders' harder
promises, the special jobs of the order of the seas, the gang partnership, the collections that stay with the first, the
crew's experience in new ports, trust 50 for everyone at the start, and the last two fixes of the victory percentage. The
computer leaders' new rules were only measured on eight games between leaders, never against a human player. **Not seen in
Firefox yet**: the living pictures, the new maps and dark mode.

### Changes

- **Guided first game:** the new-game screen asks « Est-ce votre première partie ? ». If it is, the screen opens step by
  step, with one card from Petruța at a time: first ship, first contracts, orders, repairs, the bell, virtue, trading, the
  news, then the choice of a victory. Urgent alerts, losses and pirates are never hidden. ☰ → Partie turns it on or off.
- **Everyone starts at trust 50,** whatever the flag (35 to 68 before). More contracts ask for more trust than you have on
  day one, and the first credit line and bank rate follow.
- **Clear cards:** contracts, used and new ships, trading, equipment and opportunities all say what it is, the sum, two or
  three reasons and one button. When you can't take something, one line says why, with the missing number. The payment
  window says what the delivery did to your trust; the embargo window puts gains and risks side by side.
- **Letters and summaries:** a monthly, quarterly and yearly letter in place of the scattered messages of the 1st, « Là où
  vous en étiez » when a save is loaded, a ship's year on top of its log, the month in words in the office. ☰ → Partie →
  « Lettres et résumés » turns the letters off.
- **Fewer tabs:** about 48 pages become 34. Medals: one page per victory. Office: Money, Shareholders, Reputation, War room.
  Ship: one Ship page for the sheet, earnings, equipment and log. Markets, News and the warehouse are single pages, and
  Set sail lists the few useful ports first.
- **Advisors hold your hand:** 49 short steps in the order that pays, each with what to do now and why, a « Show me »
  button that opens the right screen, and fewer messages.
- **Victory percentage in fixed points:** 0 to 75 % is getting everything ready, 75 to 100 % is the last stage. It only
  falls when something is really lost. One bar per company and one sentence on what is missing; the estimated time is gone.
- **Shareholders' promises are harder to keep and dearer to break:** profit goal 20 / 45 / 75 % of the assets (10 / 25 / 45
  before), dividend 5 / 10 / 20 % (3 / 6 / 10 before), a broken promise costs 1 / 2 / 3 ships in the next pact (always 1
  before), respect is a level to hold from 80 of reputation (85 before). A promise already signed keeps its old terms.
- **Special jobs:** the order of the seas gauge now opens better-paid contracts. Under 40, danger convoys (+50 %, 1 risk in 3
  of one pirate attack); above 75, State cargoes (+30 %, a sure inspection on arrival). About one every two months, one a
  month at the extremes, one open at a time. The risk is on the card, and in red on the map. They never move the gauge.
- **Gang partnership:** a gang city under embargo reacts when you keep selling there with a profit. Three sales in 90 days
  pass, with a warning at the second; the fourth one's whole profit goes to the gang, then it wants three more loads in
  120 days that leave you 2 % of the profit (10 % in your home port). Run them, pay it off, or refuse and live with its
  grudge for a year (30 % seizure risk at each call there). The gang's share shows before every sale.
- **Four collections stay with the first company to complete them:** « Toutes les escales » (already the case), « Tout ce
  qui flotte », « La flotte complète » and « Tout l'avenir à bord ». The size records still go to whoever does more.
- **New ports teach your crew:** your company's first deal in a port gives that ship's crew 5 days of experience, once per
  port.
- **Computer leaders in character:** Doña Lucía lies low only during her final countdown, no leader sells a ship for the
  shareholders' limit before 24 months nor buys past that limit, Hector collects from day one, and leaders keep their plan
  longer. Known weak point: Hector's first five years are poorer than before.
- **World map:** broken ice, tiny arrows on the routes, no country names, and the contracts of a ship waiting in port shown on
  the map (five at most). New styles: Seasons (the new default; snow follows the month), Political, Pixel, Fine pixel and
  Cut paper. A style you had picked is kept, « Painted » becomes Seasons.
- **Dark mode:** ☰ → Affichage. Night map with the real city lights, dark panels. Off by default.
- **Event films:** light and reflections on every film; the six endings, the storm, the sinking, the fire and three world
  news films redrawn as big fine pictures, twelve small scenes told again, nine new films for rates and prices.
- **Living pictures:** a new opening film, your ship at sea with the coasts and ships really around it, and 66 harbours with
  their landmark. ☰ → Animations off, or a slow machine, brings the fixed pictures back.
- **Portraits:** the four leaders and five advisors redrawn flat, and they all talk; Augustin the ship broker too, and he
  says his line aloud. Every company has its own picture in the ranking and the War room, and badges get a brass rim.
- **Icons:** trust is a handshake instead of a chain; buyout alerts show the domination medal.
- **Automatic refuelling of 2030+ ships can have a price limit,** one setting for the whole fleet (any price by default).
- **Games last ten years by default.** Moving the home port is gone (a forced expulsion still moves it).
- **Credits:** NASA Black Marble, USGS GMTED2010 and NOAA ETOPO1 for the new maps.

### Bug fixes

- **The fuel gauge promised more days at sea than the ship had.** Cause: it ignored the defects that slow a ship or make it
  burn more. Guard: gauge, dry-tank warning and departure card read the ship's real speed and burn, and the ship's header
  says what its defects cost.
- **A customs window left without an answer held the ship 60 days,** when 10 to 25 were announced, then let it go without the
  fine. Cause: the wait had its own fixed length. Guard: the case ends with the hold announced and the days waited count;
  the window can be put off, and says that without an answer customs take the fine and let the ship go.
- **The « Sans tache » deed survived a customs fine on stolen goods** and a parcel found by a sea patrol. Both now start it
  again.
- **A ship on a dark job could be sold or laid up** and was drawn empty. Cause: the job was not counted as cargo. It is now,
  and the bank seizes empty ships first.
- **The shallow-draught option did not count for canals.** Cause: canals read the model's draught, not the ship's. They now
  read the ship's own, like the ports.
- **Closing a panel then reopening it quickly could leave the game page** at the next close. Cause: the entry that catches the
  browser's back button was set again before the old one was gone, and left with it. Guard: a reopened panel waits for the
  old entry to be removed.
- **The English game froze for seconds on some news** (22 s for one headline). Cause: the translator tried the same pieces
  over and over. Guard: it remembers what it already tried (about 60 ms now).
- **French left in the English game:** last sentences, sums and dates in the French format, city names inside company names, old
  news lines in saves. Guard: the English screen sweep has a stricter detector and can read any released save.
- **An advisor's tip blamed late rivals** when a trust bonus simply wore off. It now only says to deliver on time.
- **The sky was missing in two news films** (« Reprise », « Acier en baisse »). Cause: skies were kept by name only, so another
  film's sky of the same name was taken. Guard: the name now includes the height and the colours.
- **The blacklist texts gave the wrong loan** to a company with « Sans tache » (40 or 60 % of the fleet instead of 50 or 70 %).
  Guard: the texts and the bank read the same share (`shadowLoan`).
- **A tender notice that could no longer appear** (« L'ami des villes, avant les autres ») is removed.
- **The Crew tab was still hidden in a guided first game** when the first ship had a skill to choose. It now opens with the
  first crew point.

## v0.061

The captain at the helm finds his own work, Appareiller opens on the city you picked, a refuel-first chip in Trade, the
profit promise counts goods you haven't sold yet, and the War room gets real push buttons. **Not balance-tested**: the
captain's new search (how far he sails empty to find a contract) and the promise's new count change what ships and
shareholders do, and no simulation has measured them.

### Changes

- **Captain at the helm:** two new settings in his window. « Chercher du travail autour » (non, 3, 7 or 15 days at sea
  empty; 7 by default): when nothing pays in port, he sails empty to the best contract in that range, the empty trip
  counted in cost and days, inside all his limits. This replaces his old blind move to the port with the most contracts.
  « Marchandise préférée »: he takes that good before anything else whenever it makes a profit, here or in range (a
  contract, or a cash purchase where it is sold). His 5-day call now says how far he looked (« rien ne paie ici ni à
  moins de 7 jours de mer à vide »).
- **Appareiller opens on the city you picked:** after a purchase, « Y aller », a tender, an opportunity card or a dark
  job, the tab opens with that city's row at the top and the « Cap sur … » card with its Appareiller button right under
  it. A refresh or a click in the list never jumps.
- **Double click a city on the map** with one of your ships selected: its Appareiller tab opens on that city. Nothing
  sails before you press Appareiller. If the ship can't go (at sea, laid up, under orders, loaded for another port,
  already there, draft, can't unload, no route, range), a short message says why. A double click anywhere else still
  zooms in.
- **Trade: « ⛽ Plein + max comptant »** on every good: one click fills the tank (or the battery, 🔋) here in cash, then
  puts the slider on the most the remaining cash still pays. It reads « Plein + cale pleine » when the full hold still
  fits, « Plein d'abord » when nothing is left to buy; greyed with the sum when the cash can't pay the fill.
- **Profit promise to the shareholders:** trade goods you bought and haven't sold yet now count at the price you paid
  (in the holds and in the warehouse), so a full hold no longer looks like a loss until the sale. Goods already there
  on 1 July, or that came with a bought-out company, don't count twice. The promise card says how much is counted.
- **War room moves:** the five move cards become ivory push buttons on a steel console, each with a lamp in the colour
  of the victory it aims at (reputation white with a gold rim). Pushed, a button sinks and lights from inside, with a
  click sound.
- **« Compagnie légendaire » medal:** the lemon-yellow outline becomes greyed verdigris, a metal like the other rings.
- **Credits:** the War room button click is « cassette recorder stop button mechanical click sound » by
  arunangshubanerjee (Pixabay), credited in the end credits.

### Bug fixes

- **After buying cargo for a destination, the Appareiller tab opened at its top,** the chosen city's card out of sight
  down the list. Cause: the card sits under the city's row in a list sorted by distance, and the tab kept its old
  scroll. Guard: the tab scrolls to the city whenever it opens with a city picked or the city changes from outside.
- **The Salon naval gala's « Voir les navires neufs » closed the whole ceremony** on its first act, before the jury's
  marks, the favourite and the parade. Cause: the button ended the gala to open the Neuf tab. Guard: the gala has no
  such button any more; the plain Salon naval window (a year with no parade) keeps it, since it closes nothing there.
- **A captain whose limits left nothing to carry** (a product tanker with oil refused, the default) called « rien ne
  convient » every 5 days forever. It now tells you once, with the reason, and his window warns you under the boxes.
- **In English, eight incident lines of the ship journal stayed in French** (blackout, heavy weather, steering failure,
  failed start). Cause: the journal keeps only the first sentence, without its full stop, and that shorter line had no
  English entry. Guard: the entries are added, and the English screen sweep that found them now waits for the Salon
  ceremony's exit (about 3 s) before going on, so a gala on the last day no longer stops it.

## v0.060

The War room gets its own room, the buyouts move to the Classement, the shareholders' screen becomes readable, Max and
Petruța swap roles, and the broker alert gets a real menu. **Not balance-tested**: the Combattants' level 2 changes a
defence number (lookouts +2 at the approach) that no simulation has measured; everything else is interface, art and
lines.

### Changes

- **War room (« QG stratégique »):** still a tab of the Office, but now its own room seen from the long side of a big
  table whose top is a deep-blue tactical screen (grid, radar sweep, your units in cyan, each rival as a diamond in its
  colour, a front line). Four big-port clocks on the wall; floor, panelling and chairs follow the office level, and the
  room goes dark while you are blacklisted. Defences, telegrams, rival files with the leader's portrait, the five moves
  and the order sheet lie on the screen as papers. Coming in from another Office tab, the office splits like airlock
  doors on a new sound and the room lights up (opened from a toast or an alert, it just appears). Selected cards,
  files and chips now fill amber instead of an outline.
- **Buyouts and claims move to 🚩 → Classement,** which now shows every company with its leader's portrait (or flag).
  Brass buttons link the Classement and the War room both ways; alerts, toasts and advisors point to the new place.
- **A rival buys a ship:** the computer leader's photo is pinned on the film, and a line says how big its fleet is now
  (« 🚢 Sa flotte compte maintenant N navires. »).
- **Shareholders' screen:** each promise shows its number in money first (« 2,93 M$ de bénéfice du 1er juillet au 30
  juin », « 704 k$ versés à la réunion »), inside its level's pill, with one coloured tag for what last year would have
  got: sûr, à portée, à la limite, risqué, très risqué. The level headers darken from prudent to bold and show the ships
  at stake as pictures. At the June meeting you pick the level first, then the promise (« Tout le tableau » shows the
  whole grid). « juste » is now « à la limite » everywhere.
- **Follow your promise all year:** a card in Office → Actionnaires (on track, borderline or behind, with what is left
  per month), a permanent line in the important notifications, and a pill under the date in the top bar showing the
  promise and how far you are; a click opens the Office tab.
- **Max and Petruța swap roles.** Max Mako « le Requin » now guides « Seul maître à bord » (buying rivals, promising
  buyouts to the shareholders), in his pushy broker voice. Petruța « DG » now guides « Le plus riche », is the default
  advisor and presents the guided tour. Each road keeps its stages and goals; only the lines change.
- **Broker alert:** the ship list becomes a menu in the game's style: the categories on the left, their ships from
  smallest to biggest with their picture, how many you already own (« · N dans votre flotte ») and how many are for
  sale now. The first row of each category, « Tous les … », sets the alert on the whole category.
- **Combattants, level 2:** armed lookouts give +2 in the approach phase on every voyage, on top of the anti-piracy
  protection and hired guards (« vigies +2 à l'approche » on the ship sheet, 🔭 on the departure's pirate line and in
  the battle report). Against an ordinary Aden attack at 14 kn: protection alone goes from 53 % to 69 % repelled,
  protection with guards from 89 % to 92 %; with no protection, 53 % to 51 %. Levels 1 and 3 are unchanged.
- **Ship sheet, Escale and Chantier:** the tab opens at once on the side view, and a slow harbour mist crosses to the
  bow view once it is drawn (a little under 3 s; no mist with animations off).
- **Credits:** the War room's airlock sound is by Artninja (Freesound, CC BY 4.0), credited in the end credits.

### Bug fixes

- **The Escale and Chantier tabs froze for a quarter to half a second** when they opened, and again after the ship
  docked, sailed, loaded or unloaded. Cause: the bow picture was drawn on the page, which waited for it. Guard: it is
  drawn in a background worker (`ui/shipbow-worker.js`); if the worker fails, the page draws it as before.
- **Combattants level 2 added nothing once the anti-piracy protection was fitted** (and said the crew put up razor
  wire). Cause: the separate razor wire was folded into the protection in v0.043, and the crew's wire only counted on a
  ship without it. Guard: level 2 is now the lookouts, a bonus of its own (`lookout` in `sim/crew.js`).
- **During the year-1 meeting, Office → Actionnaires said « Fin juin 2028, le conseil se présente ».** Cause: the tab
  read the next meeting's year while the current one was still open. Guard: while a meeting waits, the tab shows that
  meeting's own grid.
- **War room: with nothing ticked, the effect read « Rien : sa défense l'arrête ».** It now reads « Rien pour
  l'instant : choisissez ce que vous payez. »
- **Petruța's rail label said « Votre conseiller ».** It now reads « Votre conseillère ».

### Saves

- Save format 11: the advisor ids `max` and `petruta` swap, so a game in progress keeps the victory its advisor aimed
  at (only the face changes; lines already in the log keep the face that said them). Pre-0.046 Zafir saves now go to
  Max (domination). Broker alerts on a whole category are new; older alerts load unchanged. A v0.059 save
  (`tests/saves/v10-bundle59`) is checked on every test run.

## v0.059

A newspaper for the end of the game, one victory % with an estimate of the time left, and smarter computer players on
the reputation, shadow and legend paths. **Not balance-tested**: the victory % was last checked on v0.057 (8
computer games) and its thresholds (the 75 / 90 % warnings, the computer players' triggers) were set on the old scale;
the computer players' changes were not measured after their last change.

### Changes

- **« La une de la partie »:** after the end film and the results, a new button « 📰 La une de la partie » opens a
  special edition of « Le Perroquet bourré » about your game: the finish as the headline over your office, up to four
  dated stories (your first ship, a ship lost, the day you took the lead for good, your best voyage, a buyout won or
  fought off), your deeds, records and misdeeds, five figures, the final ranking and every company's net worth curve.
  The ending itself is unchanged.
- **One victory %, and how long until the win.** The rail rings, the 75 % and 90 % warnings, the victory pages and the
  advisors now share one %. Each part of a victory counts by how long it takes in your game, and the % rises as soon as
  you get closer on any part: a record half reached, a rival you now outweigh, a deed underway. Each company's victory
  page shows the estimated time to that win at its pace over the last twelve months (« ≈ 3 ans », « après la date
  limite », « pas à ce rythme »); on « Seul maître à bord », what blocks the win instead (« doit grandir plus vite que
  ses rivaux », « doit grandir », « doit mettre de l'argent de côté », « leurs actionnaires refusent »).
- **Computer players:**
  - The respected leader still sends her best-looking ship to every Salon naval until « Grand pavois », but her other
    two only when she can pay their repairs and the month of freight they lose while staying under her credit limit.
  - Outside her countdown, growing comes first: she no longer turns down a ☣ load or a tight contract for a deed when
    money is short.
  - The shadow leader lies low near its win: with ✮4 in every country but one, or a star to win back during its
    countdown, it takes no dark job that could cost a ✮4 country and keeps the others to a low risk.
  - The legend leader grows first: no record chase before office level 4 (100 M$), new ships ordered at the yard from
    level 3 when a new hull earns more than the best used one, and new hulls of the right year for the goods of the
    future.
- **Test tools (not in the game):** the analysis recorder logs war room moves, the reputation hold, and each computer
  player's refused jobs and empty departures.

### Bug fixes

- **Sole master read about 80 % with no rival bought.** Cause: the office level and the size gauge were averaged with
  equal weights. Guard: every part now weighs by its time, and votes, cash and the board's attempts count.
- **Legend read 0 % for years.** Cause: the ring counted only records already held. Guard: records count by how far
  along they are (and « Tout l'avenir à bord » by its goods carried below its threshold).
- **The shadow ring read about 20 % with no infamy.** Cause: its « Traction sur 12 mois » part read full as soon as
  no other company could win that way. Guard: the % now comes from the road (infamy, the missions for each gang, the
  order gauge, then the countdown).
- **The shadow computer player took VIP passengers far too often.** Cause: its brain counted the search odds without
  the kind of job, so a VIP passenger looked about five times safer than it is (never under 20 %). Guard: it now reads
  the same odds the screen shows and customs draw (`jobOdds` in `sim/dark.js`).

### Saves

- Save format unchanged (10). Companies start their chronicle (« La une ») at loading, and the victory road starts its
  monthly readings at loading (older readings are ignored). A v0.058 save (`tests/saves/v10-bundle58`, 3 years) is
  checked on every test run.

## v0.058

Rival campaigns become the **War room** (« QG stratégique »), a new record rewards carrying the goods of the future,
« Mers propres » gets a new advantage and the computer reputation player stops wasting virtue. **None of the new numbers
are balance-tested**: the war room's prices and effects, the new record's 6 goods and +20 % advantage, the 110 virtue
cap and the computer players' 24-month swap rule wait for the test games that follow this release.

### Changes

- **War room « QG stratégique »** (Office, fifth tab, also under the domination medal) replaces rival campaigns. Five
  moves against a rival, each aimed at one victory path: contest a record (the legend countdown waits until the holder
  redoes a proof), sow doubt (trust or virtue −4/−6/−8, the reputation hold waits for 100 again), bar its buyouts (−15
  to −30 points on the shareholders' vote for 6 months), bring down a mafia contact (one gang star lost, the shadow
  clock waits until it is won back) and hit its business (2 to 4× the money price, in two hits). Each move is paid
  officially or under the table with one to three resources (money, trust, virtue, infamy, an honour in pawn for 6
  months, a gang star, a ship lent 60 days, shipper loyalty, ship wear, a crew level…) for a stronger effect. Under the
  table can leak (30 %). The same move on the same rival waits 6 months. No more cash parry or informant clicks:
  yearly defences (lawyers, press office, security, 1 % of your net worth) take one step off the moves they cover.
  « Contre vous » lists every move against you, and a frozen countdown is an urgent alert. Computer players make one
  move a quarter at most and pay with what their own path doesn't need.
- **New record « Tout l'avenir à bord »:** carry 6 of the 8 goods of the future on real voyages. Its value is your
  smallest tonnage among your 6 most carried, so it can be beaten. It **counts as two records** (legend, image, the
  pact's honours promise) and its holder's contracts of the future pay 20 % more. New trophy: a glass dome over the
  eight goods; the two double records stand taller in the office case, which keeps 8 spots.
- **« Mers propres »:** virtue can now rise to 110 (it was: image shippers pay their best price whatever the virtue).
  Above 100 virtue brings nothing more, but a virtue loss doesn't touch your reputation while virtue stays above trust.
- **Computer players:** no ship is swapped for a better one before 24 months, and it is judged on what it really
  earned since purchase. The respected leader repairs rust first, avoids every virtue loss during her countdown, enters
  every Salon naval until « Grand pavois » and keeps her clean hulls until « École de la mer ».
- **New game screen:** the ticked « La plus respectée » chip now has a thick gold outline (the old beige one was hard
  to see).
- **Test tools (not in the game):** the analysis report counts records the way the game does (« Toutes les escales »
  as two).

### Saves

- Save format 10: running campaigns and joint-campaign invitations from older saves stop silently; voyages now keep
  their tonnes (an older voyage uses its contract's quantity) and « Tout l'avenir à bord » starts at zero. A v0.057
  save (`tests/saves/v9-bundle57`, 6 years) is checked on every test run, with the older saves that hold running
  campaigns.

## v0.057

The honours are reworked: every deed, record and misdeed card now reads name, goal in one line, gauge and advantage
(the full sentence on hover), several goals and advantages change, and one rule decides who takes a record. The
computer leaders learn those rules and get the fixes from the first analysis report. A ship's sheet also gets a ❮
button before its name. **None of the new numbers are balance-tested**: the new honour goals and advantages (Armada
2 ships, golden deals +30 %, tenders +10 %, no port fees, Sans tache's +10 % credit, Corsaire 7, 10 shippers, 10
ships, the embargo pass every 30 days, the shadow bank's 40 / 60 %, Le fossoyeur +30 %), the leaders' respect rule
(10 % of profit) and every computer change wait for the test games that follow this release.

### Changes

- **Honour cards in one line:** name, goal, gauge, advantage in a few words (« Contrats : +3 % », « Crédit : +10 %
  de la flotte »); the full sentence is on hover, on the cards, in the office and on the Salon naval screen. Each
  honours tab shows « Vos N distinctions » and what they add to your value.
- **What counts for a record:** only real voyages (hold at least half full, earning more than they cost) and ships
  kept 3 months count, from the start (Le brise-glace, Tout ce qui flotte, La flotte complète). The « on paper / for
  real » split and the « honest move » are gone.
- **One rule to take a record or a misdeed:** be first over the bar, then do more than the holder. Tout ce qui flotte
  and La flotte complète can now be beaten. Toutes les escales (66 of 66) can't, so it stays with the first company;
  if that company disappears, matching it is enough.
- **Records:** Toutes les escales counts a port once you do business there (contract, cargo bought or sold, parcel),
  not on arrival alone; it frees you from port fees and **counts as two records** (legend victory, the pact's honours
  promise, image). Le brise-glace: the holder's ice-class ships sail the Northern Sea Route all year (free escorts are
  gone). Le coup de l'année: golden deals +30 % (was +10 %).
- **Deeds:** L'Armada frees 2 ships from large-fleet costs (was 1); « Frais de siège » are now « Frais de grande
  flotte ». L'ami des villes: tender deliveries +10 % (was a one-day lead). Main tendue: aid paid at full price.
  Sans tache: 12 months without an incident at office level 3, no ship or delivery minimum, and the bank lends 10 %
  more of the fleet above the pact's ceiling (was cheaper insurance); the hover lists every incident. Corsaire: 7
  repelled attacks (was 12). Partenaires fidèles: 10 shippers (was 14). École de la mer: 10 ships (was 12).
- **Misdeeds:** « Le couteau dans le bureau » is now « Menace mondiale ». Briseur d'embargo: on the blacklist, one ship
  every 30 days may sail into a closed port (voyages only; contracts there are still refused). Ennemi public numéro un
  goes to the highest infamy on the blacklist; the shadow bank lends 40 % of the fleet, 60 % for its holder, whatever
  the pact says. Le fossoyeur: the holder's moves towards disorder weigh 30 % more on the order of the seas.
- **Computer leaders:** the sole master asks its board for buyouts only when a rival can be bought or broken now
  (otherwise for ships); swaps must also pay the broker's cut; ship earnings estimates learn from what each model
  really earns in the game; the respected leader trades like any shipowner and spends reputation when she can afford
  it; the shadow leader counts its credit when weighing a mafia fine, so it takes parcels and dark jobs again; leaders
  count records the way the game now does.
- **❮ ❯ around the ship's name:** the ❮ (previous ship, like Shift+Tab) sits just before the name and the ❯ (next
  ship, like Tab) just after it (after the Embargo stamp when there is one): same button, same shape, on the name's
  line. Each button does one thing (the ❯ no longer goes back with Shift held). The keyboard help (☰ → « Comment
  jouer ») names the ❮ too.
- **Test tools (not in the game):** an analysis report of what each computer leader did, month by month, with charts
  and checks (`tools/analysis/`, guide in `docs/testing/analysis.md`).

### Saves

- No save format change. On load, a record that had a « paper » part keeps only its real part (Le brise-glace, Tout ce
  qui flotte, La flotte complète), and the paper field is dropped. A v0.056 save holding records
  (`tests/saves/v9-bundle56`, 10 years) is checked on every test run.

## v0.056

The shareholders' pact brakes less: the bank lends more at every tier but the top one, and the board asks for its
first promise at the end of June of year 1. A company left with no ship and a debt above its credit limit now goes
bankrupt after 30 days, so it no longer blocks « Seul maître à bord ». The computer leaders get the four fixes from the
v0.055 test run. **None of the new numbers are balance-tested**: the 30 / 40 / 50 / 60 % ceilings, the first promise
in year 1, the 30 days before an empty company's bankruptcy and every computer change wait for the test games that
follow this release.

### Changes

- **Bank ceilings raised:** with no promise (charter, or a promise left unsigned) the bank lends 30 % of the fleet
  (20 % before), prudent 40 % (30 %), ambitious 50 % (45 %), bold 60 % (unchanged). A broken promise still takes
  15 points off the next ceiling, never below 30 %.
- **First promise in year 1:** at the end of June of year 1 the board's welcome film is followed by the meeting window,
  and you sign your first promise there (it waited until year 2 before). Limits rise from July of year 1, and the
  promise is judged at the end of June of year 2. Your first six months are carried to a full year (profit, reputation
  gained, deeds won × 2), so the « tenue / juste / risqué » marks compare like with like. Office → Actionnaires shows
  the promise table during the charter too, with the first meeting's date.
- **An empty company goes bankrupt:** with no ship, no ship on order and its debt above its credit limit, a company has
  30 days to buy or order a ship or repay down to its limit. At the deadline its creditors take its cash down to the
  limit; if the debt is still above, it is bankrupt. Players and computers alike. You get the banker's warning (time
  stops), a 🏦 « Faillite le … » line in the important notifications, and a warning before you sell your last ship.
  Every company is told when a rival enters the 30 days.
- **Computer leaders, four fixes:** a leader with an offer or a claim waiting (or saving for a buyout in sight) keeps
  that price in net cash until the vote, with no borrowing and no cargo loans (28 of 55 offers fell through in the
  last test); conquerors run campaigns to push a rival they cannot buy into debt, then claim it; cash not saved for a
  buyout buys ships again (conquerors ended with 4-10 ships and up to 2.8 B$ idle); a respected leader sails empty
  ships to aid calls it can reach for its fifth deed, and a leader still over its credit limit sells its weakest ship,
  one at a time (never its last).

### Saves

- No save format change. On load, a stored pact ceiling of 20 / 30 / 45 % becomes 30 / 40 / 50 % (once; 60 % is kept).
  A game already past the year-1 board introduction keeps its first promise at the end of June of year 2. A v0.055 save
  in that state (`tests/saves/v9-bundle55`) is checked on every test run.

## v0.055

« Seul maître à bord » is rebuilt: no more seas, you win by buying or breaking every rival. Your board now grants the
buyout attempts, the gate drops to office level 3, and blacklisted rivals can be bought and are taken apart. The
computer leaders get five fixes from the last test run, a blocked Salon parade keeps the Pavillon's trust, and the June
meeting window no longer scrolls sideways. **None of the new numbers are balance-tested**: the 30-day grace, −10
virtue, the 120-day pirate hunt and its +10 % per ship up to ×2, the 1 / 2 / 3 attempts, office level 3, the 85 % debt
warning, infamy weighing like trust, and every computer change wait for the test games that follow this release.

### New

- **« Seul maître à bord »: buy or break every rival.** The seas are gone (the sea table, the map tint and ☰ →
  Affichage « Mers sur la carte », sea perks, sea dues, the shippers' fund, sea alerts). You win when every rival is
  bought, broken or bankrupt, at office level 3 or more. Blacklisted rivals count too.
- **Breaking a rival (« créance »):** a rival whose debt is above its credit limit can be claimed by the company that
  spent the most against it over 12 months (campaigns, poaching, dark tip-offs), from office level 3, with Rivals →
  « Déposer une créance ». It has 30 days to bring its debt back under its limit; if not, it is handed over at its net
  worth + 20 %, debts included, with no vote and no fee, and the claimant loses 10 virtue. The target is warned the day
  the claim is filed, and every company is warned when its own debt passes 85 % of its limit while a rival has spent
  against it.
- **Buyout attempts from the board:** at the end-of-June meeting, a promise now pays either in extra ships (as before)
  or in buyout attempts (1 / 2 / 3 by tier), granted at the next meeting if kept (short: one fewer, broken: none) and
  valid until the meeting after. Each offer or claim uses one. This replaces « one buyout a year ».
- **Blacklisted companies are taken apart:** bought or broken, a blacklisted company is dismantled, not absorbed. Ships
  with an embargo stamp, dark cargo, contraband or hijacked turn pirate; seized ships stay with the authorities; the
  rest are sold for the buyer. The pirates hunt the buyer for 120 days: +10 % attack odds per pirate ship, up to ×2,
  shown in the voyage forecasts. Nothing joins the fleet. A blacklisted rival's infamy holds its shareholders back the
  way trust does, so it is harder to buy.
- **« Vos concurrents »:** the 🚩 medal's « La course » tab lists each rival as bought / to break / buyable / safe, with
  why on hover, your size against it and its debt against its limit. Petruța's route and the leaders' lines follow the
  new rule.

### Changes

- **Buyouts from office level 3** (level 5 before). The rest of a buyout is unchanged: 2.5 times the target's net worth,
  the 3 % fee, the shareholders' vote a week later, the odds.
- **A blocked parade keeps the Pavillon's trust:** when the lock is sabotaged, the Pavillon d'honneur winners still get
  their +3 trust target line until the next Salon. They still gain no show virtue (nothing they had is taken), the
  other entrants keep theirs, and the order of the seas drops by 8, as before.
- **Computer leaders, five fixes:** they keep their plan's savings before paying back debt (an indebted leader's savings
  stayed near zero); a respected leader may buy an old clean hull while no young one fits its budget; it aims at aid,
  loyal shippers and « Grand pavois » until it holds five deeds, and enters the Salon with a team that can win even at
  its virtue cap; dark jobs and parcels only while the fines at sea stay within the cash above its safety margin;
  a ship past the shareholders' limit only if it earns 1.4 times the weakest ship kept. Conquering leaders promise
  buyout attempts when a target is in sight and file claims.

### Bug fixes

- **« null » in the shareholders' meeting:** the meeting window printed « null » (or « nullnull ») where the watch line
  goes when there was none. Cause: empty lines were passed to the window as `null`. Guard: empty lines are filtered
  out before the window is filled.
- **The June meeting window scrolled sideways:** the twelve promise buttons stayed on one line each, 1,375 px of content
  in a 760 px window. Cause: buttons never wrap (`.btn` `nowrap`). Guard: the meeting window is 1,040 px wide and its
  promise buttons wrap; checked at 2560 × 1440, 1920 × 1080, 2560 × 1600 and 3440 × 1440.

### Saves

- No save format change. On load, the seas' state is deleted (sea tonnes, holders, funds, dues, the sea countdown) and a
  golden deal kept for a sea holder opens to everyone. A game saved on v0.054 has no buyout attempts until a « rachats »
  promise is judged at a meeting. A v0.054 save with the seas running (`tests/saves/v9-bundle54`) is checked on every
  test run.

## v0.054

The computer leaders now play by the v0.053 rules and share out the work against a sole master, « Seul maître à bord »
asks for its five seas held twelve months, the Pavillon d'honneur also lifts trust, the shadow bank's rate follows your
gang stars, and the board writes in March to say what the meeting will cost. **None of this is balance-tested**: the
shadow bank's new rate, the Pavillon d'honneur's trust, the 12-month hold and every computer change wait for the test
games that follow this release.

### New

- **The board's March letter:** on 1 March, a company with a profit or dividend promise gets a letter saying what the
  end-of-June meeting will cost: the dividend to keep against today's cash, or, for a profit promise, the profit at
  this pace over twelve months, the verdict it is heading for (two shorts in a row count as broken) and, when it is
  heading for broken, the make-good it would take. From March to the meeting, the important notifications show the
  amount to set aside, in red when your cash doesn't cover it, and the promise card in Office → Actionnaires shows an
  « À prévoir fin juin » line all year. Respect and honours promises can't be bought back, so they get no letter.
- **The Pavillon d'honneur lifts trust:** its winners (ties included) get +3 on their trust target until the next
  Salon, shown in the Guide and the quarterly report like the deed lines. A blocked parade (lock sabotage) loses it with
  the virtue; a foiled sabotage keeps it. The entry window, the opportunity card and the ceremony say so. Rivals get it
  too.

### Changes

- **« Seul maître à bord » holds twelve months:** the five seas must now be kept 12 months (6 before). The clock still
  goes back to zero the day you hold fewer than five seas. The 75 % and 90 % warnings follow, and Petruța's halfway
  line comes at 6 months.
- **The shadow bank's rate:** when the shadow lends (a blacklisted company, or the shadow lender of an embargoed home
  port while its parcel quota is kept), the rate is 10 % at ✮1, 9 % at ✮2, 8 % at ✮3 and 7 % at ✮4 with your home
  city's gang (your best star anywhere if your home has no gang). Trust no longer changes it, and the blacklist's
  15-point surcharge is gone. Regular banks are unchanged.
- **Computer leaders learn the new rules:** they answer the shareholders' meeting like a player, promising what the
  coming year needs; they buy past the ship limit only when the ship earns more than the shareholders' cut, and sell
  their weakest ship when it doesn't pay it; they borrow for a ship only when it earns more than the interest. They pick
  their own Salon naval entries, and shadow leaders may jam the lock. They count the sea dues and go where a shippers'
  fund is worth taking.
- **Computer leaders against a sole master:** they start countering before his countdown starts, share out his seas
  (one sea each, from the public tonnes; your company is never counted in the split), defend their home sea, keep their
  victory plan's savings apart from ship buying, and no longer switch to a plan that is failing as well.

### Bug fixes

- **« risqué » on a promise that would fail:** a company that had grown during the year could see a profit promise as
  safe at the meeting when the closed year would have missed it. Cause: last year's profit and cash were divided by the
  assets at the start of the closed year, not by today's assets, which the new promise is measured on. Guard: the
  meeting's stats now read today's assets, the same base as the promise; the computer players read the same stats.

### Saves

- No save format change. Games saved on v0.053 keep their promise; a sole master clock already running keeps its start
  day and now runs 12 months. A v0.053 save (`tests/saves/v9-bundle53`) is checked on every test run.

## v0.053

Fleets now grow with the promises you make to your shareholders, reigning on several seas costs dues that a challenger
can win, L'Armada asks for 15 ships, and the computer leaders run their companies like real shipowners. **None of this
is balance-tested**: the shareholders' pact (charter, tiers, promises, verdicts, the shareholders' cut), the sea dues and
the shippers' fund, L'Armada at 15 ships and every computer change wait for the test games that follow this release.

### New

- **Shareholders' pact:** your fleet grows as fast as the promises you make to your board. The financial year runs from
  July to June. Year 1 runs under a charter: 4 ships, and the bank lends up to 20 % of your fleet's value. At the end
  of June of year 1 the board introduces itself and asks nothing; from the end of June of year 2, each meeting judges
  the year just closed and takes your next promise.
- **Three tiers:** prudent (+1 ship, the bank lends 30 % of your fleet's value), ambitieux (+2, 45 %), audacieux
  (+3, 60 %), or no promise (the limit stays, the bank goes back to 20 %). A reputation of 70 or more adds one ship,
  under 30 takes one away.
- **Four kinds of promise:** profit (10, 25 or 45 % of your assets), respect (+5, +10 or +15 reputation points, or hold
  85, 90 or 95 if you are already at 85 or more), dividend (3, 6 or 10 % of your assets, paid at the meeting) or
  honours (1, 2 or 3 deeds or misdeeds, a record counting as two). A promise can't be changed during the year: the
  meeting tags « risqué » every promise the year just closed would have missed, and the board writes to you 6 and 3
  months before the meeting.
- **Verdicts:** kept (the whole promise, 90 % with a reputation of 70 or more); short (75 to 99 %, or one honour
  missing): the next pact gives one ship less, and two shorts in a row count as broken; broken (under 75 %): the limit
  goes back, the next pact gives one ship less and the bank lends 15 points less, and trust drops by 5. A missed money
  promise can be made good at the meeting for 1.5 times what is missing, which turns broken into short. Two broken
  promises in a row put you **under watch**: only the prudent tier, with no extra ship, until a promise is kept.
- **Past your limit, nothing is blocked:** the shareholders take a share of each month's profit before tax, 6 % for one
  ship over the limit, 18 % for two, 36 % for three, 60 % for four. The broker shows what the next ship would cost
  you. The bank's ceiling stays firm. Head-office costs past twelve ships still apply on top. The shadow lender of
  embargoed home ports ignores the pact and still lends 60 % of the fleet's value.
- **Screens:** a new Office tab « Actionnaires », the end-of-June meeting window (verdict, making good, the twelve
  promises), the board's letters, important-notification lines, each rival's pact on its card and in the buyout window,
  and seven new films of the board room.
- **The auditor:** while you are under watch, the board's auditor stands by your desk in the Office room, taking notes,
  until you keep a promise. Hover him to read the rule.
- **Sea dues and the shippers' fund (« Maître des mers »):** holding two seas or more now costs 0.5 % of your net worth
  every 30 days for each sea beyond the first (« Droit de la mer »). The dues go into a fund for each sea you hold
  (« Caisse des chargeurs »); whoever takes a sea from its master collects 90 % of its fund. A sea that falls back to
  nobody empties its fund, and standing second earns nothing. The 🚩 table shows each sea's fund and your monthly dues.
- **Salon naval reminder:** a month before the show, its opportunity card comes back with the FLASH, even if you closed
  it, with a toast saying how many of your ships are entered.

### Changes

- **L'Armada needs 15 ships** kept six months (18 before), all at work at the same time at least twice.
- **Computer leaders play like shipowners:** they pick trips on real profit per day, buy another ship while the next
  one still pays its head-office cost, swap their weakest earner for a ship earning 1.4 times more, and fund their
  victory plan with the money the fleet can spare, all of it during their own or a rival's countdown. No switch at a
  fixed date, level or sum is left. Each leader has its own appetite for risk: Hector is the most careful, then Amani,
  then Zafir; Lucía is the boldest and borrows up to 80 % of her fleet's value. Computer companies sign shareholders'
  pacts too.
- **Akinyi Odhiambo is now Amani Kamau** (« la Gardienne », Kijani Shipping, Mombasa).
- **Iran's flag** now shows its red emblem: the plain ring read as a lifebuoy on the ceremony's flagpoles.

### Saves

- Games saved before this release keep their current fleet (4 ships at least) as their limit and the old bank rule
  until their first end-of-June meeting. Sea funds start empty.

## v0.052

The Salon naval gets a parade: once a year, send up to three of your best-looking ships to the show, let the jury rate
them in anchors and win virtue, the Pavillon d'honneur and, after four wins, a new deed. **None of this is
balance-tested**: the parade's virtue, the jury's favourite, the « Grand pavois » deed and its advantage, the computer
rivals' entries and the lock sabotage all wait for the test games that follow this release.

### New

- **Salon naval parade:** from the 2028 show, each January Salon naval is announced 60 to 15 days ahead in one of six
  big ports (never the same twice in a row), with an opportunity card and a toast. Enter up to three ships; each must be
  at the quay of the show port before 1 January. Missing the show costs nothing. The entry window shows each ship's
  visible hull and deck defects, a certain refusal, and the price and days of an overhaul at the show port: the
  best-looking ships win, and the jury keeps its marks secret until the day.
- **The jury's marks, in anchors:** on 1 January each ship gets 0 to 5 anchors and 💚 virtue for them (at most 2 per
  ship). The company with the best total wins the **Pavillon d'honneur**: 💚 +2 and the front page (ties share it).
- **The jury's favourite (« Coup de cœur du jury »):** one ship gets an extra anchor and a little virtue above the cap.
  Its reasons are only revealed in the results; a gold glow hops between the ships until you click « Ouvrir le pli ».
- **The 1 January ceremony:** the room darkens, spotlights sweep and a stage rises with red curtains, flags of the
  competing countries and a valance. Acts: the year's new technologies, the jury's marks company by company (with a
  short note under the weakest ships), the favourite, the Pavillon d'honneur, then the winners' ships parade under
  confetti (by day one year, by night the next) and « À l'an prochain ! ». Its music is a new waltz, « Le Grand
  Pavois ».
- **New deed « Grand pavois »:** win the Pavillon d'honneur four times. Its advantage: press campaigns against you hit
  half as hard. The office's deed case now holds nine medals.
- **Rivals parade too:** computer companies (the four leaders included) enter at the announcement, stop taking freight
  a month before, sail to the show and repair their hull and deck at its yard.
- **Lock sabotage (« Saboter l'écluse »):** a company with ✮2 in any gang can pay 6 M$ to jam the lock before the
  winners' parade. The jury still rates and crowns, and the win still counts for the deed, but the winners stay at the
  quay and lose all their virtue from the show; the order of the seas drops by 8. The odds of being caught are shown
  before paying (about one in four, fewer when the seas are lawless, more when they are controlled): caught, the
  parade goes on, the saboteur is named, loses 6 💚, pays half the price as a fine, and the order rises by 3. Victims
  get no warning. Shadow-leaning rivals use it too.

## v0.051

Computer rivals get faces and a will to win: four named leaders who pick a victory, change course when it fails, and
team up against whoever starts to win. « Maître des mers » goes back to its 100 000 t floor and asks for 5 seas of 7,
the most respected victory gets new rules, and shadow companies get three costly moves. **None of this is
balance-tested**: the leaders and every computer change, the 5 seas, the three respect rules, the full aid call and the
family moves all wait for the test games that follow this release.

### New

- **Four computer leaders:** Prince Zafir « l'Acheteur » (Sabre d'Or Holding, Dubaï), Akinyi Odhiambo « la Gardienne »
  (Kijani Shipping, Mombasa), Doña Lucía Ferrer « la Madrina » (Colibrí Transportes, Puerto La Cruz) and Hector Lebrun
  « le Collectionneur » (Cabinet des Mers, Le Havre), each with a portrait, a motto and three plans (one victory most of
  the time, two others sometimes, one never). In the new-game screen each computer seat takes « Dirigeant au hasard » or
  a leader of your choice. Their rival card shows who they are and what they usually aim for.
- **Leaders change course:** every three months from month 18, a judge compares each company with the others. A
  leader far behind twice switches to a plan where it is still in the race (at most once in two years), and the news
  says « X change de cap ». Your advisor warns you too when you are far behind (at most every six months), and suggests
  another path only if you are in the race there.
- **Leaders counter whoever starts to win:** every leader watches who is close to a victory and works against
  them: loading in the sole master's weakest sea and its own strongest one, going after the legend's records, smearing
  the respected company, reporting a shadow company's shady clients. Once a countdown runs, they go all in. Your
  advisor's « En tête » line names who leads.
- **Leaders speak:** their portrait appears in the talking box when they act against you, parry, suffer, or near
  victory (the same 75 % and 90 % alerts, in their voice).
- **Leaders build up first:** they earn money and grow their fleet before paying for their goal, and a leader aiming
  for legend also takes shady work and embargoed destinations with part of its fleet.
- **« Maître des mers »: 5 seas of 7, traffic floor back to 100 000 t.** The local shipowners of v0.050 are gone: a sea
  nobody holds goes again to the company that loads more than half of its tonnes, once it sees 100 000 t in all. With
  one sea per office level, the victory now needs office level 5.
- **« La plus respectée »: back to 100 within 30 days.** The six months start at a perfect 100, as before. If your
  reputation falls under 100, you have 30 days to get back (the days keep counting); miss it and the six months start
  over. The deadline shows in the important notifications. This replaces « never under 95 ».
- **The council's backing (« Le conseil vous soutient »):** at its yearly session, a council seat whose six months are
  running can choose its own backing instead of a measure for the world: for 90 days its reputation counts 5 points
  higher for the hold (never above 100). That year the world gets no measure and the order of the seas no lift. Every
  player is told.
- **Loyal shareholders:** against a buyout offer, each reputation point up to 85 still takes 0.3 point off the odds;
  each point above 85 now takes 2.3 (a company at 100 is 60 points harder to buy, was 30).
- **« Main tendue »: an aid call answered in full counts double.** Deliver every contract of one emergency call and
  each delivery counts 2 for the deed (a note tells you when it happens).
- **Shadow companies' family moves:** a blacklisted company that is « de la famille » (✮4) in the four embargoed
  countries can pay for three moves, each six months, once a year, announced to all: « Loi du silence » (30 M$: reporting
  a shady shipper no longer lifts the order of the seas), « Conseil acheté » (40 M$: the council rejects every measure)
  and « Douane à la solde » (20 M$: customs tips on its ships are wasted). Losing a ✮4 ends them.
- **Mombasa becomes a green city**, and Djibouti takes its place as a Mafia home port (big version). A saved company
  in either port gets its new perk on load.

### Fixed

- **A respected company was smeared every day.** Symptom: a computer rival launched a press campaign against the
  company close to a victory, the target parried it, and a new one came the next morning, about a hundred in two and a
  half years, draining its cash until it was bought out. Cause: a parried campaign ends at once, and the computer had
  no wait before attacking the same target again. Guard: a computer company now waits 30 days after its last campaign
  against a target before the next one (`BASE.campaignGap`), parried or not.

## v0.050

A ship's condition is now a **defects logbook**: each worn part shows its own issues, their effects at sea and which
yard can fix them. Every sea of « Maître des mers » also gets its local shipowners, and rewritten papers are priced
on the ship. Three rule changes are **not balance-tested** and wait for the next full balance pass: the defects
logbook with its crew changes, the local shipowners (measured on one 16-game run only, played together with rival
counters that are not in this release) and the new papers prices.

### New

- **Defects logbook (« Carnet d'avaries »):** the Escale tab opens on a list of defects in three parts (Coque,
  Machines, Pont et sécurité), 28 in all. Condition stays one number: 100 %, minus 3 per minor defect and 6 per
  serious one. Each defect has its own effect at sea (fuel, lost knots, loading time, more of one kind of incident),
  and a minor defect left 6 months turns serious, with a warning 30 days before. Two new incidents come only from
  defects: the ship takes a list, or loses all power and drifts. A visibly rusty hull costs 💚 −1 per call in
  image-conscious ports.
- **Inspections read the logbook:** a worn ship is boarded as before, but it is **immobilised** only for a defect
  marked 🏛 (under the council's « Inspections dans tous les ports », a serious defect too). The logbook, the alerts
  and the repair advice warn you before you sail.
- **Yards by size:** a small yard fixes the deck and minor engine faults; a medium one adds the whole engine and minor
  hull defects, and patches a serious hull defect back to minor at half price; a large one fixes everything. Each
  yard is cheaper on one part. Tick the defects to repair, with quick chips and the condition after.
- **Gear and crews look after their part:** the onboard workshop fixes a minor engine defect every week at sea,
  nanomachines a minor defect every month up to their cap, and ice class keeps the keel safe in the ice. Spécialistes
  de l'entretien: hull and deck wear −6 % per rank, and at rank 3 the crew fixes a minor deck defect every 14 days for
  free. Mécaniciens experts: engine wear −6 % per rank, and their speed bonus is now +1.25 % per rank (was +1.5 %).
- **A slimmer fuel pump** sits under the logbook; the header's condition tile opens the logbook and the fuel tile
  opens the pump. Second-hand ships and the auction room show their logbook before you buy.
- **Local shipowners in every sea:** each sea counts 200 000 t per port and per year of local traffic. A sea nobody
  holds goes to the company that loads more than half of all its tonnes, the locals' included (shown in grey at the
  end of each bar in « Les sept mers »). Keeping a sea is unchanged. This replaces the 100 000 t traffic floor.
- **Rewritten papers are priced on the ship:** 3 % of the ship's value today (at least 100 k$), times the gang's going
  rate, which swells and sometimes flares up (shown in words on the card and on each shady port's page). The
  Mafia's friendship (Client, Ami, Famille) brings the price down everywhere. If the papers are traced, the ship is
  held 30 days and then comes back clean. A stamp moves the order of the seas ▼0.5, papers ▼1.
- **Ship type names open what the ship can carry:** click a type with its ▾ (broker, fleet, ship panel, Set sail,
  auction) to see its goods, with the ones still to come greyed and dated.
- **Next ship button:** ❯ after the ship's name opens the next ship of the same fleet (Shift: the previous one), and
  Tab on a ship panel does the same.
- **Equipment pictures in the ship panel header:** the fitted gear shows under ✎ ✕, with its effect on hover; a
  click opens Chantier. Clicking the ship's name centres the map on it (the ◎ button is gone).
- Older saves load (save version 9): every ship gets a logbook matching its condition.

## v0.049

« Maître des mers » is simpler to follow: seven seas instead of sixteen regions, counted in tonnes, and a sea you
take stays yours until someone actually loads more there. The new rule is **not balance-tested**; it waits for the
next full balance pass like the other recent rules. The traffic floor (100 000 t) is a first guess, not measured.

### New

- **Seven seas instead of sixteen regions:** Europe, Afrique, Moyen-Orient (Djibouti included), Inde et Asie du
  Sud-Est, Asie de l'Est et Océanie, Amériques, Grand Nord. Each has its own list of ports; the home-port picker keeps
  its groups.
- **A sea counts tonnes, not points:** the tonnes loaded on paid voyages (contract, trade, emergency aid, hold at least
  half full) over the last twelve months, counted in the sea where the voyage loads and the one where it delivers.
  Ships 5 years old or less count 1.5 times, ships over 20 years half. Ship size gives no bonus of its own.
- **A sea stays with its master:** an unheld sea goes to the company that loads more than half of its tonnes, once
  the sea sees at least 100 000 t in all. After that it stays yours as long as nobody loads more there, and passes
  straight to whoever does: it no longer falls back to « personne » when a rival's single voyage comes in.
- **One sea per office level**, and the victory is **4 of the 7 seas held for 6 months** (it was 8 of 16). The 🚩
  table « Les sept mers » shows tonnes, the cap, and the ships coming to take a sea, as before.
- **Petruța's route is rebuilt** around the seas: Votre mer, Deux mers, 4 mers, Les garder, with new lines and a
  warning when a rival loads close to your tonnes in a sea you hold.
- Older saves load: the seas and their tonnes are rebuilt from the voyages already made.

## v0.048

Buying a rival now goes through its shareholders, the company colours are easier to tell apart, and hovering the
ranking shows who holds which sea regions. The new buyout rule is **not balance-tested**; it waits for the next full
balance pass like the other recent rules.

### New

- **Buyouts go to the shareholders' vote**, for players and rivals alike. Once you weigh 2.5 times a rival (office
  level 5, as before), you offer +20 % to +100 % above its net worth, paid in cash only if the buyout goes through.
  Every try costs a fee of 3 % of its net worth, lost either way. Its shareholders meet and vote **7 days later**; the
  odds are shown before you offer (a higher offer helps; the target's reputation and public infamy, and your own
  infamy, hold them back; your reputation helps) and the offer must still hold on vote day (size, price in net cash),
  or it falls with its fee. You are warned as soon as it stops holding. After a refusal, no new offer to those
  shareholders for 3 months. One successful buyout a year. The vote date and odds show on the rival card and in the
  important notifications, and a target sees the best odds of any rival that can buy it.
- **Two verdict films** for the vote, taken in turn, accepted or refused, in both companies' colours (☰ → Scènes →
  « Vote des actionnaires »).
- **A bought company's region points no longer change hands overnight:** they stay in their regions as nobody's
  (grey hatching in the 🚩 table) until they leave the twelve months.
- **Seven company colours instead of ten:** Ambre, Framboise and Brun are gone, as they blurred with Orange, Citron and
  Rouge on the region map. A saved game with one of them gets a free colour, with a one-line notice.
- **Hover the ranking to see the regions:** anywhere on the score card, the map shows every region in its holder's
  colour; on a company's name or emblem, only that company's regions, with a small card naming them.
- **Storms turn half as fast** on the map.
- **Augustin warns about the single-hull old tanker** on its broker listing, in red, with the fines it risks on hover.
- **A name finds a song** for the office jukebox.

### Fixed

- **An ice-class ship was turned away by the gang at Sabetta in its longer ice window.** The board stayed empty,
  « Activer vos contacts » said the port was frozen, and jobs to a seasonal port were refused, while contracts already
  counted the ice class. Cause: dark jobs, the board and the contacts used their own ice test. Guard: they all use the
  same one as contracts (`iceOpenTill` in `sim/ice.js`).
- **The pirates' « Négocier » price now shows exactly** (it was rounded with ≈), and a captivity reads « 30 à 60
  jours » instead of « 1 à 2 mois ». Cause: those screens wrote their own numbers. Guard: the screens now read the
  simulation's values.
- **Some simulation files crashed when loaded first** (in the test tools, never seen in the game). Cause: one module
  copied another's function while the files were still loading. Guard: the code check now loads every simulation
  module alone and fails if one cannot.

## v0.047

Holding a sea region now pays, the world's news stirs the order of the seas, and storms look like a satellite photo.
The two rule changes (region holders' advantages, world events moving the gauge) are **not balance-tested**; they wait
for the next full balance pass like the other recent rules.

### New

- **A region you hold pays off** (« Maître des mers »), for players and rivals alike, in every port of that region:
  port dues −25 % on arrival (−36 % with the « Toutes les escales » record), golden deals twice as often (a deal won
  that way is kept for the holder 5 days, then opens to everyone as usual; others see it greyed with the date), and
  prospecting +10 points of odds, on its own line « région tenue ». Nothing changes while the sole master victory is
  switched off. What is already signed stays as signed.
- **Ships coming to take your region:** the 🚩 region table shows, for each region you hold, the rival ships on their
  way laden there and the points they bring (⛵, a red ⚠ when they would take it at today's points); hover lists each
  ship, its port and date. The important notifications warn as soon as ships already under way would take one of your
  regions. One line under the table says what holding a region gives.
- **World news stirs the order of the seas:** hard times (pirate wave, drought, recession, refinery crisis or
  breakdown, oil surge, Suez closed by tensions) pull the gauge 3 points toward the Mafia star; good times (record
  harvest, trade recovery, Asian stimulus, container rush, oil glut, a foreign tanker's spill that tightens controls)
  push it 3 points toward the gold star. Only inside Équilibre (40 to 75), never out of it: the silver line, the
  sanctions lift, the emergency council and the waking pirates stay in the companies' hands, and nobody's pull changes.
  Each push shows its arrow and cause on the card, its line in the event's « Pour vous », and a world row in both
  star hovers.
- **Sea regions readable on the pixel maps:** on the two pixel map styles, each holder's colour is now clear on the dark
  sea, blue and turquoise holders get light hatching, and region names are in ink with a halo in the holder's colour.
  On every map style the edge between two holders is crisp, so two colours no longer blend into what looks like a
  third company.
- **Storms seen from above:** clouds in spiral arms (three for a cyclone, a comma for a winter storm), loose bright
  patches past the arms, a dark eye on a big cyclone, and new lightning: a thin forked bolt that whitens the clouds
  around it, in a quick double flash.
- **A few more names get a reaction.**

### Fixed

- **A move of the order of the seas could hide the month's ▼ / ▲.** The first move of a month sometimes landed its
  arrow over the ▼ / ▲ that appears in the stage pill. Cause: the arrow was placed before the card was redrawn
  (`pump` in `ui/seaorder.js`). Guard: it is now placed after the redraw.
- **Some hovers ran their lines together in English.** A hover written one sentence per line came out as one long
  line once translated. Cause: the translator split the text into sentences and joined them back with spaces
  (`bySentence` in `i18n.js`). Guard: a line break between two sentences is kept through the translation.

## v0.046

« Seul maître à bord » becomes « Maître des mers »: you win it by ruling the world's seas region by region, not by
outgrowing everyone, and a new advisor, Petruța « DG », guides that path. The new victory was **measured on one run
of 16 AI-only games** against v0.045 on the same seeds (all 16 won in both, first victory at a median 8.4 years
against 7.8, sole master 3 wins against 4); it waits for the next full balance pass like the other recent rules.

### New

- **« Maître des mers »:** hold 8 of the world's 16 regions at the same time for 6 months. A region belongs to the
  company that made more than half of its points over the last 12 months (12 points at least in all, otherwise to
  nobody). A paid voyage (contract, trade, emergency aid) that leaves with its hold at least half full scores in the
  region where it loads and the one where it delivers: 1 point for a ship up to 15 kt deadweight, 2 up to 40 kt, 3 up to
  90 kt, 4 up to 200 kt, 5 above, so five coasters weigh as much as one giant. Dark jobs, parcels and empty legs score
  nothing. With 8 regions the clock starts and every company is warned; under 8 it starts again. Buying or ruining
  every rival still wins at once.
- **The old three steps are gone** (buy one rival, be worth more than all the others together, hold that lead 24
  months). Buyouts work as before and become a shortcut: the bought company's points leave with it, and the ships you
  keep score from the day of the buyout.
- **Regions on screen, no new button:** the 🚩 page « La course » shows the region table by continent (holder and
  share, your share, the regions within reach), and the map is tinted by holder while that page is open, or always
  with ☰ → Affichage → « Régions sur la carte ». News and notifications when a region changes hands.
- **Rivals chase regions too:** conquerors lean their laden voyages toward the regions closest to them, and every
  rival defends its home region once another company passes 40 % of its points.
- **New advisor Petruța « DG »** replaces Prince Zafir on the sole master path: harbour master of Constanța, few words,
  long silences, rarely pleased, always fair. Her route: your region, then three, then eight, then keep them. Her own
  portrait on the quay of her port, with her mouth shut through every silence, and her own rail icon.
- **More hidden voices,** and a few captains with a temper.

### Saves

- A game in progress switches to the new rule when loaded: region points are rebuilt from each ship's last voyages,
  the old « number one » clock is dropped, and a company that had picked Zafir now has Petruța.

### Fixed

- **Advisors' mouths kept moving through some « … » pauses.** Cause: the talking animation reads the text two letters
  at a time and only paused when « … » was the second of the two (`timeline` in `ui/advisors.js`). Guard: the pause now
  looks for « … » anywhere in the pair.
- **Hurricane closures half in French in English.** Hovering the « En ce moment » chip of a port a hurricane will close
  showed the notice in French when one of your ships was affected. Cause: the hover joins its lines (the notice, then
  your ships) and the translation only reads a single line (`tipOf` in `ui/worldnow.js`). Guard: each line of a chip's
  hover is now translated on its own, as on the order of the seas card.

## v0.045

Every ending now has its own song and its own film.

### New

- **One end song per ending:** a sailors' chorus for the sole master, a celebration for the most respected, a saga for
  the legendary company, a dark drinking song for the shadow fleet, « Au soleil couchant » when time runs out (it
  replaces the old fanfare) and a lament, « Le quai désert », when every player company has gone under. The song plays
  for every player, whoever won, and each one joins the jukebox once heard.
- **One film per end song,** played full screen before the results: the winner's colours, house flag and three finest
  ships (your own emptied office when the game is lost), timed to the song. « Passer ⏭ » or Escape skips it, it is not
  shown with illustrations off (☰ → Scènes), and « 🎬 Revoir le film » on the results screen plays it again with its song.
- **Lighter hurricanes on the map:** the ring around the danger zone is gone; the darker sea and the rain still show it.

### Fixed

- **Music after « Continuer à jouer ».** After a win, going on playing left the sound on the end screen: the victory
  song, then silence, no level song and no sea. Cause: going back to the game never told the sound it was back
  (`continueEndless` in `main.js`). Guard: the end-of-game docs list what « Continuer à jouer » must restore.

## v0.044

Hurricanes become a real choice and can close ports, crews of rival ships can brawl on the quay, and both get their own
films. Hurricanes and crew brawls are **not balance-tested** yet (they wait for the final balance pass).

### New

- **Go around or cross a hurricane.** When a storm of force 10 or more will lie on a ship's route within 24 hours, the
  game pauses and a window shows both options with their cost: going around (or waiting for the storm to pass) costs
  time and fuel but no damage; crossing keeps 80 % of the speed but the hull and the cargo suffer (containers and
  vehicles the most, bulk and tankers the least). Serious-accident odds are shown, with a red line when the hull could
  fall low enough to sink.
- **Keep the choice per ship** (in the window, or ship sheet → Crew → Decisions): the crew then decides alone and only
  asks again when crossing could sink the ship or the detour would make a contract late. Captains at the helm and
  rivals pick the cheaper option.
- **Ports closed by hurricanes.** A hurricane passing over a port closes it for 1 to 7 days by force, announced 24 hours
  ahead, then the quays stay congested for as long. Contract deadlines for that port move back by the closure; ships
  arriving wait at anchor. Shown in the news, the important notifications, « En ce moment », the port page, the Set
  sail list and the departure risks. A new hurricane zone in the western Caribbean reaches the Gulf of Mexico.
- **Hurricanes stand out on the map:** clouds grey with force, a darker sea and rain from force 10, the danger zone
  rimmed in blue, the eye's forecast track for 72 hours, and lightning at force 11 and 12.
- **Crew brawls.** Two ships of rival companies docked in the same port can brawl on the quay (2 % a day per port).
  More Combattants points win, then the more seasoned crew, then experience, then the bigger ship. The winner gains a
  little trust; the loser stays 2 more days in port, and the contract on board gets 2 more days so it is never made
  late. A ship that brawled sits out 30 days.
- **Two new films:** a hurricane hitting one of your ports, and a crew brawl on the quay (won or lost). Each can be set
  to scene or notification in ☰ → Scènes.
- **A name flag for the selected ship:** a sailcloth flag with its name and company colour replaces the big ring.
- **Rival names in their colour** inside sentences (news, notifications, dialogs), so you see at a glance who did what.
- **Contracts a slower speed can reach stay listed.** A contract out of fuel range only at the slider's speed is no
  longer hidden in « Hors de portée »: it shows greyed with the fastest speed that reaches it, and the speed slider
  stays on the Contracts tab.
- **New ships from the Chantier tab:** the plaque of a yard that builds new ships opens the broker on that yard.
- **A calmer intro:** the coaster sails slower toward the sun, and only one horn sounds before the title song.
- **More hidden voices,** and a famous name can now speak on a ship too.

### Fixes

- **Arctic routes hidden under the top bar.** Fully zoomed out, the top bar covered everything north of about 77° N,
  ships on the Northern Sea Route included. Cause: the world's top edge sat at the screen's top edge. Guard: the map
  can now be dragged down until the world's top sits just under the bar (`topInset()` in `ui/map.js`, read live from
  the bar), the opening view unchanged.
- **A future good's name cut off in its goods tile.** « Conteneurs de centres de données » needed three lines in its
  tile; renamed « Data center modulaire » (English « Modular data centre »), and the English « Trucks and heavy
  equipment » became « Trucks and diggers ».
- **A ship and its captain both due a departure sound** only played the ship's; the captain now speaks once the ship's
  sound ends, and the same sound never plays twice.

## v0.043

Ship equipment is reworked around a new Chantier tab, ships are seen from the bow in port and at sea, and three
pieces of future equipment arrive with their own films. The equipment rework is **not balance-tested** yet (it waits
for the final balance pass).

### New

- **A Chantier tab on every ship.** It sits after Escale, normal in a port with a yard and greyed (still clickable) at
  sea or without one, so a yard can be spotted at a glance. It gathers what the yard does (or the nearest yard),
  repairs, the five-year survey, the ship's build options and its equipment.
- **A shorter equipment list.** « Protection anti-pirates » merges the citadel and the razor wire at the citadel's
  price, and a new « Atelier de bord » halves the damage and length of breakdowns and leaks and makes fires rarer and
  less deadly. Modern navigation, the fire system, lone razor wire and the permanent guards are gone: a saved game
  refunds each of them once at the price paid, with a line in the ship's log.
- **Armed guards per voyage.** A tick box on the departure's pirate line hires guards for that voyage only, at
  5 000 $ a day in pirate waters (3 days minimum), with the chance to repel boarders shown before and after.
- **The transponder stays on.** Once fitted it can no longer be switched off: no gap in the track and no collision
  malus.
- **Future equipment.** The onboard AI (2029, the crew learns 15 % faster and can reach 8 skill points instead of 6, still earned at sea),
  wind rotors (2032, less fuel and a little virtue every month at sea) and nanomachines (2033, the hull repairs
  itself) are fitted at a yard once they arrive, each announced by a short film.
- **Rivals fit equipment too,** by route and age: protection or guards on pirate routes, hiding places for the shadow
  fleets, a workshop on old ships, the propeller on young ones.
- **Ships seen from the bow.** The picture at the top of the Escale and Chantier tabs now shows the ship from the bow,
  in fine pixels: moored at a terminal that matches its type in port, with a bow wave at sea.
- **Augustin is twice as big,** the Occasion cards show each ship in a bottle, and he adds a tasting note to every
  listing.
- **A song for halfway.** When the music moves to a level's second song, a notice cheers you on with how much is left
  before the next level. Under 20 on the order of the seas, « The Harbour March » now plays for everyone, shadow fleet
  included, and the pirate song unlocks in the jukebox once a pirate wave makes the news.
- **Advisors say why a score fell.** On the 1st, if trust or virtue lost 2 points or more last month, your advisor
  names the main cause and how to win the points back.
- **More hidden voices,** and a few old ones remade.

### Fixes

- **The music restarted again and again near a level line.** A net worth hovering around 5, 10, 23, 55, 175 or
  600 M$ switched the song back and forth at every payment, each time from its intro. Cause: the music followed the
  level line with no margin. Guard: it moves up at the line as before but goes back down only 10 % under it.
- **Advisors scolded tankers and reefers for sailing back empty.** Their contracts already pay for the empty way
  back, yet those trips counted in the empty-voyage tip and in Max's « Gagner à l'aller et au retour » stage. Cause:
  the tip counted every ship's empty legs. Guard: the empty legs of tankers, gas carriers, reefers and car carriers
  are left out, and the first time one sails back empty your advisor explains that it is normal for that ship.

## v0.042

The ship broker gets a face, shipyards get logos, and a few hidden voices are redone. Display and voices only: no
rule, price or save change.

### New

- **Meet Augustin, the ship broker.** A pixel bust in a brass frame now sits at the top of the Occasion and Vendre
  tabs, with one line in a speech bubble: a listing from your alerts is on sale, nothing within your means, the ships
  held for you, or a greeting that changes each week. He talks about hulls like vintage wine and never says anything
  the cards don't show. The cash, credit and head-office lines sit under his bubble, and the quay scene for a broker
  alert is now « Augustin a trouvé votre navire ».
- **Every shipyard has its own logo.** A bold two-tone symbol per yard replaces the specialty emoji on the yard
  buttons and the cancelled-order card, and is painted on a riveted steel plate on the yard plaque.
- **The yard tag moves to the corner.** In the new-ship order window and the cancelled-order window, the yard's brand
  and specialty now sit at the top right, facing the title, instead of over the showroom picture.
- **More hidden voices.** One more name answers back, with a little surprise at sea, and the broker has a word for a
  certain company name.

### Fixes

- **Some hidden voices were hard to hear.** A few lines started a little late, ended a little early or played quieter
  than the others, and one French voice was hard to understand. Cause: the recordings were cut and levelled by ear.
  Guard: they are recut on the author's timings, levelled with the other voices, and the unclear French take is
  replaced.

## v0.041

Shipyards each get a specialty and sometimes sell a cancelled order, golden deals become the best offer for real,
the advisor moves out of your ships' way, and scenes start with their sound. Yard specialties, cancelled orders and
the new golden-deal pay are **not balance-tested** yet (they wait for the final balance pass).

### New

- **Every shipyard has a specialty.** Shanghai gives bigger holds, Yokohama the eco engine and Singapour the +1 knot
  engine (delivered with full bunkers), Dubaï the shallow-draught option, all for free; Busan delivers gas carriers,
  VLCC, ULCC, Capesize and giant container ships 30 % sooner; Rotterdam ships wear 20 % slower for life. A free option
  shows « Offert » in the order window and adds nothing to the ship's value, so there is nothing to flip.
- **Yards have names.** Each yard is now a brand with its city in the name (all names made up), national yards too.
- **« Commande annulée ».** About every four months a yard sells a half-built ship from a cancelled order, 10 % under
  its price, with no flag aid, delivered 20 to 30 days later. It shows among the opportunities and rivals can take it
  first. The discount stays in the ship's value: an instant resale loses money.
- **Golden deals are the best offer, every time.** A golden deal is now priced to pay at least 50 % more per day than
  the best other contract in its port for the ship size it is meant for, checked every day while it is open (its pay
  only goes up). The ★ tag, golden card and coin sound only show on a ship the deal beats by at least 25 % a day over
  every contract it could take there; elsewhere it is a plain card.
- **The advisor pops in on the left.** The talking box used to sit at the bottom of the map, over your ships. It now
  slides in from the left over the opportunities column, under its button, with a light bell strike.
- **A new projector sound for scenes.** Small films now open with an 8 mm film camera starting to roll (2.5 s),
  replacing the short click and whirr of v0.037.
- **A new sound when trust drops**, a man doing a cartoon crow in place of the real one.
- **More hidden voices.** Some names now speak again now and then when they arrive in port (one arrival in twenty),
  and a few new names answer back.

### Fixes

- **Golden deals often paid less than a plain contract.** A golden deal paid its own cargo's usual freight × 1.6–2.2
  but was never compared with the other offers in its port, and every ship whose hold fitted heard the coins: a ship
  much bigger than the cargo carried those tonnes at its own cost and did better on an ordinary contract. Cause: no
  comparison with the port's offers. Guard: the deal is priced against the port's best contract every day, and gold
  only shows where the test says it pays.
- **Ship names were crossed by the hull's lines.** On some hulls (laden container ships, tankers, old cargo ships)
  the white boot-top line or the trim ran through the name near the bow, so letters misread. Cause: the name was
  painted over the hull's lines without keeping a clear row. Guard: every letter keeps a bare row above and below
  it and clear columns at its sides, the line gives way under the name, and a check over 3,520 renders of every ship
  type found no letter touching a line (86 before).
- **The scene sound came late or not at all.** The projector waited its turn behind the bell, trust and virtue
  sounds, so a harp or bell still playing pushed it back by up to four seconds, often after a short scene had already
  closed. It now starts the instant the scene appears, whatever else is playing; the bell, trust and virtue sounds
  that arrive meanwhile wait for it instead. Game sounds also load all at once, so it is ready for the first scene.

## v0.040

The order of the seas now visibly moves, Max shows you around from the first minute, two company colours stop
looking alike, and a handful of English display bugs are gone. Display and voices only: no rule, price or odds change.

### New

- **Watch the order of the seas move.** Every move of the gauge, by any company, shows its arrow and cause on a small
  cream note in the card's title row (never over the map, no figures). The month's trail stays on the bar: a dotted
  needle where the order stood on the 1st and a hatched stretch since then, with ▼ or ▲ in the stage pill.
- **A compass needle marks the order.** The round marker becomes a two-tone compass needle that leans toward where the
  order heads this month and stands upright when it is still. The Mafia's silver star on the card is outlined in
  purple, the gold star in white.
- **Max shows you around.** The guided tour opens with Max, and every bubble of the tour shows his portrait and name.
- **Two clearer company colours.** Vert is now a leaf green and Turquoise a lagoon blue; saved games switch to the new
  colours on load.
- **More hidden voices.** A few more names answer back, and some answer again later in the game. Cosmetic only.
- **Finances shows cargo loans and net cash**, so it adds up with the top bar's « emprunté ».

### Fixed

- **The guided tour started without its presenter.** Symptom: the welcome window and the first bubbles had no advisor,
  then Max appeared at the first contract. Cause: only the first-contract bubble carried his card. Guard: his portrait
  is part of every tour bubble (`guideFace`).
- **A typo in the tour.** Symptom: « la plus basse de deux notes » in the reputation step. Cause: a slip in the text.
  Guard: corrected to « des deux notes » (English "the lower of the two scores").
- **English screens showed French and odd numbers.** Symptom: « fait », « la sienne », « rachat » on the race page and
  rival cards; "$1.733" for 1,733; "300 M$" instead of "$300M". Cause: missing dictionary entries; a number translated
  twice lost its thousands comma; the k/M unit of a lone amount was read as a word. Guard: entries added; a comma
  followed by exactly three digits is never read as a decimal comma in English.
- **Finances didn't match the top bar.** Symptom: the top bar's "borrowed" was bigger than Finances' bank debt. Cause:
  cargo loans weren't listed in Finances. Guard: Finances lists cargo loans and net cash.
- **An alert date lost its year.** Symptom: "victory on 28 August" meant next year's. Cause: the important
  notifications dropped the year for next year's dates as well as this year's. Guard: only this year's dates drop it.
- **Two companies looked like one on the map.** Symptom: Vert and Turquoise hulls and rings could not be told apart.
  Cause: the two colours were too close. Guard: both changed, and new colours are checked against the other nine.

## v0.039

A small release of voices: a few more hidden names now answer back.

### New

- **More hidden voices.** Some names you give your ships and captains are recognised and now speak up, recorded by the
  author, in French and English where both takes exist (the other take plays while one is missing). Cosmetic only,
  as always: no name changes money, odds or records.

### Fixed

- **A hidden voice was cut short.** Symptom: one recognised name played only the start of its line. Cause: the sound
  file had been trimmed at the first pause of the recording. Guard: the whole take is now kept with its natural
  silence, and every voice file is cut from the author's full recording.

## v0.038

Giant ships and the car carrier get real work, ports grow during the game, and the technology race slows back down.
**Not balance-tested:** the giant cargo pool, the large-volume premium, trucks, the car carrier's new loads, the
Grands travaux, the new calendar and the « dernier cri » trust bonus were built to the owner's picks without a balance
run; the late game in particular is not adjusted (owner's call, 2026-12-11).

### New

- **Giant-size cargo.** About twenty cargoes too big for anything but a Capesize, VLCC, ULCC or giant container ship are
  open at once around the world, each larger than the next smaller ship takes on that route.
- **Prime de grand volume.** Every contract over 150 000 t pays 30 % more (tag « grand volume +30 % » on the contract).
- **Camions et engins 🚚.** A new good (trucks, buses, tractors, plant) for the car carrier only, 6 000 $/t, traded by
  every port with a ro-ro terminal (16 exporters, 18 importers). It has its own tenders and its spot on the Navires
  spéciaux shelf.
- **The car carrier takes more.** Machines roll onto its ramps and, once they arrive (April 2030), wind turbine blades
  ride its decks, both priced like on the ships they usually travel on. It now loads in 21 ports instead of 12. The
  broker's pros and cons for the car carrier and the four giants say so.
- **Grands travaux: ports that grow.** About ten projects in a 10-year or endless game (about four in a 5-year one,
  none in a 2-year one), opening 2028–2036: a deeper channel, a bigger port, a new terminal or a new trade. Each is
  announced 18 to 24 months ahead in the news, on the port page (🚧) and, while the works run, by a magenta
  « Grands travaux » line under the port's name on the map; the company based there gets a note and an important
  notification. Opening day comes with a film (nine variants) and the port changes for everyone. Ports only grow.
- **New goods arrive with a film.** Each future good gets a short film on the day it arrives (where it is made, the
  good up close, the first lot on a ship of its year), under ☰ → Scènes « Événements du monde ». Its « Marchés »
  button opens Markets → Goods, where arrived future goods sit on their own shelf, « Marchandises d'avenir », with
  their ports and the ship generation they need.
- **« Dernier cri » trust bonus.** Each ship in service ordered this year adds +1 to your trust target, up to +3,
  until the next ship show (on top of the recent-fleet and future-contract bonuses, which don't change).

### Changed

- **The technology race slows back down.** One invention a year from 2028 to 2033 (the v0.036 calendar), electric ships
  from 2032 and big electric ships from 2035, then a yearly step from 2034. The eight future goods now arrive one every
  nine months, from January 2028 to April 2033. Saves from v0.037 move each ship's generation to the year that carries
  the same inventions: no ship loses one.
- « Tout ce qui flotte » now counts 15 of 18 goods.

### Fixes

- No player-facing bug fixes in this release. The expert players (balance tools, not in the game) were brought up to
  the v0.037 rules, count routine repairs and the large-volume premium, and stop losing their Mafia stars.

## v0.037

The Mafia's stars, shipyard showrooms, a fairer profit tax and an easier road to « La plus respectée ». **Not
balance-tested:** the Mafia's stars and the dark-job changes (customs weight per kind, drops at sea), and the
reputation changes (level 3, Mers propres, L'Armada, moral credit, trusted carrier, inventions by 2030) were built to
the owner's picks without a balance run.

### New

- **The Mafia's stars.** Each gang city rates you from ✮1 Coursier to ✮4 De la famille.
  - Climb with parcels, favours (a loan, an envelope ✉ to carry, a hideout at the quay) and dark jobs.
  - « Activer vos contacts » (ship's Contracts tab, at the quay with empty holds) finds missions for you alone.
  - Each star unlocks a perk in that city: cheaper papers, a late job forgiven, never searched.
  - A film when your contacts find work, and one per country for each star won or lost.
- **Dark jobs split by star.** The board opens at ✮3. The VIP, drugs, sanctioned crude and LNG and the big job need
  ✮4. Three new ✮3 jobs: counterfeits ✨, cigarettes 📦 and toxic waste ☣, each with its delivery film and news report.
- **Closed ports once blacklisted.** Drugs bound for a port you can no longer enter are handed to a fast boat offshore
  (a new film shows the plan; the coast guard's odds, higher than in port, are on the terms), then the ship sails on to the
  nearest open port. Migrants land through an open back door nearby (Mersin, Alexandria, Es Sider, Jorf Lasfar, Arzew),
  paid for that distance.
- **Shipyard showrooms.** Each of the nine yards shows the ship in its own hall, in its country's style, floating in a
  display basin under the spotlights, with the yard's harbour through the window.
- **Ships on order, shown being built.** Under « En construction » in My fleet, and on a 🚧 tag at the yard on the map:
  click to watch the hull rise in the drained basin, stage by stage, with the delivery date and days left.
- **Moral credit.** Each deed you hold forgives one late or damaged delivery a year: the shipper's penalty stays, the
  trust loss doesn't. The Hauts faits tab shows the credit left.
- **Trusted carrier.** At reputation 90 or more, every shipper pays 5 % more (tag « 🤝 confiance +5 % » on the
  contract, fixed at signing).
- **Rivals in the Office.** A fifth Office tab, « Concurrents », shows the rival cards with buyouts and campaigns (the
  🚩 page keeps them too).
- **A song for a lawless world.** When the order of the seas falls below 20, everyone hears « The Harbour March », a
  new song that takes over the other situation music (victory in sight, blacklist, a rival about to win) until the
  gauge climbs back. The company with « La flotte fantôme » in sight keeps its own villain theme. Unlocked in the
  jukebox.
- **Scenes start with a projector.** Every small film (incidents, parcels, dark jobs, campaigns, world events, the
  council, the warehouse, trophies) now opens with the click and whirr of an old film camera instead of the three
  bells. The office lift, the blacklist board and the pirate party keep their own sounds. The bell stays for notices
  and for pauses with no scene.
- **Shady payouts sound the part.** The parcel paper catches fire with a real match and flame, and the dark-job
  envelope is counted by a banknote machine before the cash register rings.
- A few famous captains now make themselves heard.

### Changed

- **Shadow victory.** You now need the blacklist and ✮4 in each of the four embargoed countries, then pull the order of
  the seas down to 10 and hold it there 6 months (everyone is warned when the clock starts).
- **Customs odds per kind of dark job.** Port customs × your ship's discretion, now weighted by the job: passengers are
  the easiest to find (×2.2), weapons, drugs and sanctioned cargo ×1.7, toxic waste ×1.5, cigarettes and counterfeits
  the hardest (×1.3).
- **Campaign Mafia ties** come from your stars (+5 % per star above ✮1, up to 80 %), no longer from infamy.
- **La plus respectée** needs office level 3 instead of 4. **Mers propres** comes after 2 clean years instead of 3.
- **L'Armada** is now kept for real: the largest fleet held 6 months, all of it at work at the same hour on at least
  two days. The record card shows the fleet, the months kept and those days.
- **The technology race is faster.** Two inventions a year, all six out by 2030 (2028 hulls and engines, 2029
  refuelling and sails, 2030 electric and nanomachines), then a yearly step. The eight future goods open with them.
  Ships already built or on order keep every invention they had.
- **New-ship options move into the order window.** The ship as delivered on the left (picture, pros and cons,
  figures, redrawn at each tick), the options on the right with what each adds to price and delay, greyed with the
  reason when the model can't take one yet.
- **Viktor talks less.** He tells you once, per city, when a gang starts trusting you; to see what it offers, bring a
  ship to its quay with empty holds.
- **Flotte button count.** The number on 🚢 Flotte now always shows how many ships wait for your orders in port, in
  your company colour.
- **Bell, trust and virtue sounds** no longer overlap: they play one after the other, after a scene's projector.
- **Vendetta map mark** shows a lit dynamite stick 🧨 instead of the gang's fedora.
- « Avitaillement automatique » is now « Ravitaillement automatique ».

### Fixes

- **A sudden tax bill on the 1st.** Symptom: 4.84 M$ vanished on 1 March with no word, after buying 31 M$ of goods in
  January and selling them in February. Cause: the profit tax is monthly, and a trade bought in one month and sold in
  the next was taxed on the whole sale, the buying month's loss forgotten. Guard: losses carry forward to the next
  months (`taxDue`, `company.taxLoss`), buyouts stay out of the tax base, and the next tax is shown in Office →
  Finances and Résultats, with a warning in the last 7 days when it is larger than your cash.
- **Viktor as a broken record.** Symptom: with a few trusted gangs, Viktor spoke about every posted job, about three
  times a month and once a week at a shadow home port. Cause: each job had its own line. Guard: one line per city for
  the whole game (`A.gangs`).
- **Half the board out of reach once blacklisted.** Symptom: after the blacklist, 11 of 12 drug destinations and 6 of
  7 migrant destinations were closed ports. Cause: jobs were posted for every company with the same destination.
  Guard: each company gets its own route on the shared board (`jobRoute`: a drop at sea or a back door).

## v0.036

Many small adjustments. No balance numbers moved outside the new VIP job, which was not measured.

### New

- **Dark jobs are offered at the quay.** Port pages and the shadow medal page no longer list a gang's jobs or their
  dates, only the gang's trust and who else works for it. When a ship with empty holds is in a gang port and the board
  has a job it fits, the gang makes its pitch (a film, now one of two: the black car or the new stowage plan, never the
  same twice in a row), then its board opens with every job, those this ship can't take greyed with the reason.
- **Parcels and dark jobs share a ship.** A discreet parcel no longer blocks a dark job, a sanctioned cargo or the big
  job, in either order. Customs still search each one on its own, and the risk that a parcel catch makes the job late
  is shown before taking either.
- **New dark job: the VIP passenger « Passager de marque » 🎩.** Any ship with empty holds, 10 to 16 M$, one leg to a
  far port. Customs find him at twice a parcel's odds, never under 20 %. Caught, the ship is held 3 days with no fine,
  but the Mafia that lost him opens a vendetta for a year: the first of your ships to arrive by sea and sit empty at a
  quay in that country blows up or vanishes, uninsured, unless you pay the blood price (the job's pay). Shown before
  taking the job, then on a violet map mark, in the important notifications, on the port page, in the Set sail list
  and in a confirmation before sailing there.
- **Advisors catch up.** Every advisor's money tip names your least cost-effective ship since purchase (Office ›
  Results › By ship, « Rentabilité »), at most twice a year. Grace becomes « la Grande Dame du Conseil », leads you to
  a seat at the maritime council and says which measure fits. Max teaches how honours add to your value. Viktor no
  longer lists jobs in advance: he names the cities that have work for you, hints at the goods, and leaves the ship to
  you.
- **Order of the seas, explained.** Hovering the knife or the star on the order card lists what drags the order down
  and what lifts it, with each cause's weight, and your own weight on the knife side.
- **Opportunities arrive as breaking news.** A new tender, bargain lot, auction or prospecting lead slides in under a
  « FLASH » band in its colour, timed with the Maritime Alert jingle (off with ☰ → Animations).
- **Sounds.** The pirate party scene plays its own song, then hands the music back (unlocked in the jukebox once
  heard). Trust going up now sounds like a bowling strike. The no-receipt parcel paper burns with an 8-bit crackle
  before the cash register rings.
- **Balance tools** (not in the game): four expert players, one per victory, that sit in a player's seat and play to
  win their own path.

### Fixes

- **Small order moves were erased.** Symptom: in a real game, ten parcels left the order of the seas at 60. Cause: the
  gauge was rounded to a tenth after every move, and a parcel early in a company's repetition ramp moves it by 0.004 to
  0.04. Guard: the gauge, the month's causes and the pull keep their full value; only screens round.
- **Next dark job dated year -112053.** Symptom: an empty slot on a gang's board read « Prochaine affaire noire le 17
  août -112053 ». Cause: the line was computed without the game state since the shared boards. Guard: empty slots
  follow the slots the simulation actually posts, and show a date only once it is set.
- **Sanctioned cargo priced for the wrong ship.** Symptom: a coaster saw « ≈ 2 × fret » on a tanker's cargo. Cause: the
  card priced the cargo with the ship docked. Guard: it now names the ship the cargo needs (« Pour un pétrolier »…),
  and a ship that can carry it shows the same price as the job itself (`sanctionPay`).
- **Advisor box over the order card.** The advisor's talking box now steps around the order-of-the-seas card.

## v0.035

**Balance in progress.** Four tournaments of 64 rival-only games went into this release (one company per victory
path, played on to year 14). The last one, before the green tax cut went from 60 % to 30 %, gave reputation 35 first
victories, sole master 14, shadow 7, legend 3 and no winner 5. That is not balanced yet, and legend is still rare.
The next step is rivals that each play to win their own victory, so tests show what a player who knows the game can
do. Ship families and starting cities were not measured.

### New

- **Honours are worth money.** Every deed, record and misdeed you hold adds to your company's value: 2 % of your
  assets for one, 8 % for two, 18 % for three, 32 % for four, 50 % from five. A celebrated company is harder and dearer
  to buy and weighs more toward « Seul maître à bord ». The bank and office levels still look at assets alone. Shown in
  Office → Finances (« dont image ») and on every rival card.
- **Sanctions can be lifted.** When the order of the seas holds at « Surveillées » or better (75) for six months, the
  sanctions on Iran and Venezuela are lifted, announced 30 days ahead, with a film. If the order later falls under 40,
  they come back, also announced 30 days ahead. Contracts keep the terms they were signed with. The gangs stay, and
  the shadow victory still asks for a dark job in all four countries.
- **Green cities reward virtue.** Based in Auckland, Vancouver or Sydney, your profit tax shrinks as your virtue
  rises: nothing at 60, up to 30 % less at 100. Shown on the home-port card and in Office → Company.
- **Parcels show what a catch would cost you.** A discreet parcel's offer says when its fine is a tenth of your
  company or more, in red from a quarter (« une prise peut la couler »), and Viktor warns before he pitches one.
- **Pirates follow the tension.** Pirates no longer fade when the seas are well policed: above the middle of the gauge
  they stay as they are. Under 40 the Mozambique Channel and the South China Sea wake up, under 25 the Bay of Bengal
  and the Caribbean off Haiti. A pirate wave world event (about once a year, 4 to 8 weeks) makes one zone far more
  dangerous, with its own film, and recessions and droughts feed them too. At reputation 100 your ships defend
  themselves a little better.
- **Answers to the shadow fleet.** The informant can now tip customs off about a rival's dark cargo (3 M$, once a year
  per rival, +2 virtue). Every catch lifts the order of the seas by 3 and cuts the carrier's pull. The council's embargo
  patrols became « Chasse aux trafics » (customs find parcels and dark cargo 1.5 times as often). Campaigns against a
  blacklisted company cost no virtue and never leak. Under 40 the maritime council meets in emergency session: the
  best reputation at 75 or more picks one more measure, once per fall.
- **Gangs share their boards.** A gang's jobs are now offered to every company it trusts, first come first served, and
  a gang served by two companies plays them off against each other (20 % less pay). The order of the seas reacts to a
  company's dark moves more as it repeats them: an odd job barely shows, a shadow career pulls hard.
- **« Le Juste »** is earned after two clean years, lost at the first listed act with a 15-point virtue fall, and can
  be won back after two more clean years. **« Mers propres »** now asks for three years without polluting cargo
  instead of four.
- **Rivals.** The Old firm borrows a bit more and the Pioneer renews its ships later, so both grow faster. The virtuous
  rival goes after deeds (clean cargo once its fleet is built, armed guards on risky trips). The shadow rival weighs
  what a caught parcel would cost before taking it.
- **Films:** the pirates' party on the beach or a jetty for a pirate wave; sanctions lifted at an oil terminal; sanctions
  back, as the customs launch closes the channel.

### Fixes

- No player-reported bug in this release.

## v0.034

**Not balance-tested.** This release changes no rule or number. It only adds a display to the order-of-the-seas card.

### New

- **The shadow victory on the order card.** A silver line on the order-of-the-seas bar marks 10, where the shadow fleet
  wins (shown only while that victory is on). Clicking the card now also lists who pulled the order down over the
  last 12 months, biggest first, with an « en lice » tag for each company that can win it.

### Fixes

- **Two tooltips stayed in French in English.** Symptom: the repay chips in Office → Finances (« Rembourser … ») and
  the switched-off transponder warning on a ship at sea showed French text. Cause: both tooltips glue a sentence to a
  variable part, and the English dictionary had no entry for the whole template. Guard: entries added; the English
  screen sweep (`tools/i18n-screens.mjs`, run at release) is what caught them.

## v0.033 (bundle 33)

**Not balance-tested.** Nothing in this release was measured as a whole: the honour advantages, the order of the
seas, the maritime council, the shadow rework, the big job and the tax raise have never been through a balance run.
Only the head-office costs were measured on their own, on an earlier test build. Balance comes later.

### New

- **The order of the seas.** One world gauge, from Sans loi to Sous contrôle, shown on a card right of the ranking
  (knife on the left, star on the right, five stages, no number). Dark jobs, parcels, misdeeds and months on the
  blacklist wear it down; emergency aid, denunciations, deeds and months at reputation 90 build it up; it drifts back
  to the middle, which is the game as it played until now. Six rules slide with it for everyone: embargo fines,
  customs finding parcels and dark cargo, inspections of worn ships, pirate attacks, insurance and premium contracts.
  Hover the card for today's rules, click it for what moved it this month and who did it. Crossing a stage is
  announced to all; a voyage keeps the odds of its departure day.
- **The maritime council.** A company at reputation 90 with three deeds, off the blacklist, chooses one measure a
  year for six months, announced 30 days ahead: inspections everywhere, embargo patrols, or a clean cargo charter.
  It plays in an assembly scene (☰ → Scènes « Conseil maritime »).
- **Honours give advantages.** Every deed, record and misdeed now gives its holder one perk in its own field
  (cheaper insurance, earlier tenders, better golden deals, gangs paying more…), written on the honour before you
  earn it and in the news when it changes hands. Deeds keep theirs; records and misdeeds lose it with the honour.
  What you signed stays as signed when a perk changes hands.
- **The shadow fleet path, rebuilt.** Every port of an embargoed country now has a gang (eight in all, four of them
  new in Russia's other ports). Once a gang sees you as a reliable partner, its board posts one dark
  job a month (every week at your shadow home), taken from the Contracts tab of an empty ship docked there; saying
  no costs nothing. Tankers, gas and bulk carriers get sanctioned cargoes, paid about twice an ordinary freight.
  You see how close you are to the blacklist in jobs, and the shadow medal page shows the road: each gang, its
  jobs, your pull on the gauge against the leader's. The shadow fleet no longer waits 7 years with a ship count: on
  the blacklist, with a dark job from each embargoed country, it wins when the order of the seas falls to 10, and
  the company that pulled it down hardest over the last year takes it.
- **The big job of the year.** A blacklisted company is offered, once a year, one job that shakes the world: arms
  that close Suez for three weeks, stolen crude that sinks oil freight for a month, or a paid strike in a rival's
  home port. The rumour gives the region and the date at once, any rival can pay customs to watch, and the carrier
  can dump the cargo.
- **« Le fossoyeur »** now goes to whoever made rivals lose the most through campaigns (at least 50 M$), and
  changes hands like the other misdeeds.
- **Head-office costs past twelve ships.** Twelve ships are free; each one beyond costs 250 k$ a month more than the
  one before (20 ships: 9 M$ a month), shown before every purchase and in Office → Finances. Shadow fleet, Armada
  (18 ships) and École de la mer (12 trained ships) need smaller fleets. In a buyout you tick which of the bought
  ships to keep; the others go to the broker that day. Rivals keep their fleets lean too.
- **Lowest profit taxes raised.** Every flag under 12 % moves halfway to 12 % (Dubai, Singapore and Colón now 6 %).
- **Advisors.** Zafir and Max know the head-office costs (grow with bigger ships past twelve). Viktor teaches the
  new shadow road, says when a gang's job is waiting and when the big job is ready. Gang trust shows in three plain
  sentences, never numbers, on the port page and under the parcel's paper.
- **New films.** A drug drop at sea by night; the dark job's aftermath now plays on the TV in your own office; the
  arms aftermath follows your pickups into town, then the ruined street the next morning; seven warehouse films
  (opening, theft, damaged goods, storm or fire; ☰ → Scènes « Votre entrepôt »); four parcel handovers drawn at
  random (night quay, café terrace, alley with a scooter, taxi at dawn).
- **New opportunity sound**, « Maritime Alert ».

### Bug fixes

- **Golden deal coins rang for deals the ship could not take.** The first-sight sound and blink ran for every golden
  card, including those under « Hors de portée ». They now run only when nothing blocks the deal, and an
  out-of-reach deal still rings later for a ship that can take it.
- **The selected ship's name in the top bar was too small** (about 11 px instead of 16): the style of the line under
  it also caught the name. The rule now targets only that line.
- **Dark job offer film:** the truck stopped behind the henchmen; they now step aside to let it park.

### Saves

- Older saves keep loading (save format 5 unchanged, new fields filled in). A save with more than twelve ships pays
  head-office costs from the day it loads, with a one-time notice. Old dark-offer clocks reset once. A v0.032 save is
  now part of the save tests.

## v0.032 (bundle 32)

### New

- **Campaigns against a rival replace the dirty tricks.** The nine old tricks (paid pirates, bought officials and
  bogus holds, sabotage, delayed payments, bank pressure, price war, smear, crew poaching) are gone: each hit one
  port, zone, ship or shipper, rivals dodged them and nobody saw a result. Now you run one campaign per rival from
  its card (🚩 → Concurrents): pick a front (its ships through la Mafia, its customers, its image) and a step
  (Avertissement, Offensive, Guerre ouverte). The price follows the target's size (0.5 %, 1 % or 2 % of its net
  worth); over two months it loses about twice what you paid, hit by hit, on its real ships, and both sides see
  every hit. Every campaign costs you virtue, may leak (scandal, fine, both names in the news), and the target hears
  a rumour with the parry price: what the attackers paid, which stops the rest. The informant, the customs tip-off
  (now with a confirmation) and shipper poaching stay.
- **Hit together.** A joint campaign (step 4) is two companies paying 2 % each for 250 % of an open war. Computer
  rivals can invite you, or each other, but only against the company closest to a victory (from 75 %); you have
  10 days to join or decline, and an AI turned down goes alone. You can invite a computer rival too; inviting another
  human player is not possible yet.
- **Mafia ties hit harder.** On the ships front, each point of infamy (secret file included: the gangs know) adds 1 %
  to the target's loss, up to +80 % at the blacklist line. Shown on the ships tile and in the forecast.
- **Watch your campaign land.** When a hit lands, the companies that paid for it watch an original film on the
  rival's real ship, in its colours: sabotage on a night quay or at sea, paid pirates, bought officials blocking the
  quay, a price war at its booth, a smear poster over its advert. The victim keeps its warning and its parry.
  ☰ → Scènes « Coups de vos campagnes ».
- **Dark jobs get their own films.** A delivered dark job now plays its own film (weapons, drugs, clandestine
  passengers) instead of the parcel swap, and its aftermath in the news gets one too (passengers: a sober film,
  rescuers and an ambulance, no bodies). The aftermath news no longer adds « C'est votre cargaison… »: you know.
  ☰ → Scènes « Suites de vos affaires noires ».

### Balance

- **Measured before release, victories only** (48 computer-only games on the previous rules, same seeds): rivals
  ruined by a bankruptcy fell from 5 to 1. Games won before the time limit: 13 of 16 (16 before), by the Most
  Respected 7 (6 before), Sole Master 5 (6), Shadow Fleet 1 (2), Legendary 0 (2). A conqueror going all-in for Sole
  Master wins 19 of 32 games around year 6.4 (17 of 32 before). About 20 campaigns a game, 80 % by conquerors, a
  third parried, a quarter leaked; a finished campaign takes about 4 % of its target's net worth. Ship families and
  home ports were not measured with this change.

### Saves

- Older saves keep loading. Old tricks still running in a save stop when it loads (nothing refunded); a ship
  already held by bought officials serves out its hold, without a lawyer.

## v0.031 (bundle 31)

### New

- **Advisors teach their victory.** Each advisor now walks you along « La route » of its victory, one stage at a
  time: a goal for the coming months, how that part of the game works and why, and your progress. Viktor, for
  example, explains how discreet parcels pay and which ships hide them, how to win a gang's trust, where dark jobs
  come from and why small old cargo ships suit them. The card shows the whole road, and monthly tips now say what to
  do next, why, and where to click, from the second month; Viktor points at the best-paid parcel waiting where your
  ship is.
- **Home-port warehouse.** Build one warehouse in your home port (1 M$ for 40 000 t, enlarge once to 120 000 t for
  2 M$ more) to stock goods while you wait for a better price: « Votre entrepôt » on the home port's page, « Mettre en
  entrepôt » / « Charger depuis l'entrepôt » on a ship's Trade tab at home. It always costs money, full or empty (a
  monthly fee plus 1 % of the stock's value), and carries risks shown before you build: theft, damaged goods, storm
  or fire, with optional insurance for the goods. No perishables, no financed, dubious or dark goods; stock never
  serves a tender in its own port, and goods bought and sold at home only get their cost back. The bank sells the
  stock before it seizes any ship. Rivals never build one.
- **Name your saves, 10 slots.** ☰ → Sauvegarder now asks for a name (this game's last one, or your company, is
  proposed) and offers 10 slots; Enter saves in the marked slot, and writing over a different game asks first. The
  Charger lists (☰ menu and title screen) show the name, companies and date, with a ✕ to delete a save. Old saves
  keep loading; saves are packed (about 7× smaller) so ten long games fit in the browser's storage, and a save
  that does not fit keeps the old one and says so.
- **Ships seen from above by default** on the map in new games. Side view and three-quarter stay in ☰ → Affichage →
  Navires sur la carte, and a view you already picked is kept.

### Fixes

- **Advisors asked for a victory's end targets in the first month.** Symptom: Viktor asked for 16 cargo ships in
  month one, scolded empty voyages that his own dark jobs need, and a voyage carrying a parcel counted as empty.
  Cause: the first tips came from where test companies ended up, not from what a player learns on the way. Guard:
  stage goals are sized to the moment, a victory's numbers only appear in its last stage, every tip opens with the
  move to make, and a trip with a hidden parcel counts as laden.
- **The advisor's ▼ covered the last word** of a long line in the talking box. Guard: the box keeps room for it under
  the last line.

## v0.030 (bundle 30)

### New

- **Advisors.** Five advisors, each with a personality of their own, now guide you toward a victory of your choice:
  Max Mako « le Requin » (the richest at the time limit, by default), Prince Zafir « l'Acheteur » (Sole Master on
  Board), Grace Hautecœur « la Grande Dame des quais » (the Most Respected), Leo Kwan « le Blouson » (Legendary
  Company) and Viktor Grom « l'Iceberg » (the Shadow Fleet). Max greets you during the first contract; after it you
  pick who advises you, and you can change once a month for free. Each one gives you two concrete first moves for
  its victory with your progress, announces your milestones on the way and gives at most one tip a month in a
  talking portrait at the bottom of the map; the « Conseil » button under Journal opens their card. No bonus: they
  guide, they don't play for you. Each victory also gets its own colour, texture and outline (rail medals, cards).
- **Deeds raise your trust:** each of the first five deeds now raises the trust target by 3 points (up to +15),
  shown as its own « hauts faits » line in « Votre cible ». The Most Respected victory could not be won by an honest
  company before (trust stalled below 90).
- **Scenes no longer restart time by themselves:** each scene shows the time buttons (❚❚ ▶ ▶▶ ▶▶▶, keys 1 to 3)
  at its bottom left; the speed you pick applies when the last window closes, and closing with ✕ leaves the game
  paused. Scenes always followed by a window (parcel delivered, held, seized, hijack, customs, discreet offer, dark
  job) close on their own after one play and open it.
- **Music button** 🎵 in the top bar between the time controls and ☰ (key M): music on or off, effects and ambience
  keep playing.
- **Buttons reviewed:** money buttons read « Verbe · montant »; rival attack buttons show their price; one close sign
  ✕ with a larger click area; Esc with nothing open opens ☰; the tender card's « Marchés » becomes « Où acheter »;
  map styles renamed « Pixel » and « Pixel fin »; New game duration and difficulty use segmented bars, victory chips
  take their medal colour.
- **Vieux briscards level 2: « Préparer ‹navire› »** on open city tenders picks your docked empty ship that can buy
  the good and deliver soonest, and opens its Négoce or Set sail tab ready to go. Navigation only.
- **Sanctions hearing scene:** embargo fines now play a courtroom scene where the gavel falls three times and the
  gold flies off, the pile sized to the fine.
- **A few more names get a reaction** when you type them. Cosmetic, with one grim exception.

### Fixes

- **Advisor cards, the sale receipt's seal and the jukebox notes lost their colours or phase.** Symptom: cards
  without their victory colour, the receipt seal and jukebox notes on their default value. Cause: the DOM helper
  `h()` set style objects with `Object.assign`, which ignores CSS custom properties (`--adv`, `--seal-at`,
  `--juke-phase`). Guard: `h()` now sets every `--` property with `style.setProperty`.
- **The game restarted on its own after a costly event.** Symptom: after a fine, seizure or other scene, time ran
  again at once, leaving no time to react before the next blow. Cause: closing a scene restarted the default speed.
  Guard: a scene never restarts time; the player picks the speed under it, and ✕ leaves the game paused.
- **Two close signs (✕ and ×) and close buttons too small to hit.** Guard: one ✕, at least 28 px of click area on
  opportunity cards, toasts and save rows.

## v0.029 (bundle 29)

### New

- **Legend records can be taken back:** each of five records now keeps a solid part next to its full count. A voyage
  counts for real when its hold is at least half full and it earns money; a ship counts for real once owned 3 months.
  A record held "on paper" can be taken back by a rival whose real count beats the holder's and reaches half the bar,
  "complete" records included. The Records tab shows « sur le papier (N pour de vrai) » or « solide ». The legend
  victory now asks for five records kept 6 months; everyone is warned when the countdown starts, and it appears in the
  important notifications.
- **Emergency « Abandonner le contrat… » button** at the bottom of the Set sail card of a ship loaded for a contract,
  in port, before it sails (also when its destination is closed). The window shows the whole price first and its red
  button unlocks after a 3-second countdown: a penalty of 100 % of the contract's pay, trust −15, a stain for « Sans
  tache », the shipper refuses you for 180 days, 12 h to unload. Delivering late always costs less.
- **Port search:** a new « Ports » tile in the rail opens a narrow panel to search the ports by name, goods exported or
  imported, yard, size, terminals, "takes my ship", status and home perk. Matching ports light up in teal on the map
  and are listed nearest first with days at sea.
- **Name easter eggs (cosmetic only):** some ship, captain and company names you type now get a hidden reaction (a
  line, a sound, a touch on the map). No money, odds or records attached.
- **Optional hardcore outcomes** (« Issues définitives »): a box on the New game screen. Such a game keeps one save,
  written whenever anything happens, with no manual save or export, so a bad roll can't be reloaded away.
- **Transponder switch at sea:** the « discreet » transponder now also has a switch on the Voyage tab. Switching it at
  sea leaves a gap in the track until arrival: in a country that enforces sanctions, inspectors notice it 1 time in 3
  (150 k$ fine, ship held 3 days, and the transponder doesn't count at that call). Switched on in port and kept on all
  voyage, it leaves none. Every warning shows before you switch.
- **More dark jobs at a shadow home port:** every free, empty ship there gets an offer, at most every 7 days (was 60 %
  of the time, every 25 days). The shadow rivals get the same.
- **Combattants' insurers' bonus** (rank 3) is now paid only if the ship is insured, as with every other insurance
  payout.

### Fixes

- **City tender bonuses could be farmed.** Symptom: splitting one tender delivery into 100 t sales earned 10 to 15
  times the trust and virtue. Cause: every delivery earned the full bonus. Guard: each later delivery to the same
  tender earns 40 % of the previous one (100 %, 40 %, 16 %…), and emergency aid works the same way per goods type;
  the cards show your next share (`VIRTUE_SOURCES.repeat`).
- **Save and reload rerolled any risk.** Symptom: a caught dark job went through within three reloads. Cause: the
  random draws change with any small action. Guard: the optional hardcore outcomes above.
- **A cheap smear counted as ruining a rival.** Symptom: one 300 k$ attack on a dying company counted as domination's
  first step and toward « Le fossoyeur ». Cause: a bankruptcy went to the last rival that attacked within the year.
  Guard: it now goes to the rival that spent the most on hostile moves against it that year, and only if that reaches
  10 % of the victim's highest net worth that year (`HONOURS.ruin`).
- **Legend could be bought with empty moves.** Symptom: empty port calls, 100 t ice shuttles and hulls kept a day won
  four records by year 4.7 and locked every rival out. Guard: the solid parts and the 6-month hold above.
- **Switching the transponder for the last hour halved the sanctions odds.** Cause: the switch was read only on
  arrival. Guard: the gap in the track above.
- **A late dark job at your own shadow home made the gang hold a grudge,** although refusing there is free. Guard: no
  grudge at home; the offer window says what lateness costs in each port.
- **Stuck contract cargo.** Symptom: a ship loaded for a contract whose port then closed to it (blacklist, pollution
  ban) waited with its cargo forever, and a detained ship with contract cargo could not be sold. Guard: the abandon
  button above.
- **The contract card said « Réputation +6 » where it meant virtue.** Fixed.

## v0.028 (bundle 28)

### New

- **Stronger crew skills:**
  - **Beaux parleurs** now cut every bad line at cash-in (late penalty, damage reserves, dispute withholding,
    renegotiation) by 25 % per rank (was 12 %), and the receipt says how much they saved. At rank 3, prospecting
    answers at once with better odds, a bad-faith dispute is talked down on the spot (you can still denounce the
    shipper), and late payments come twice as fast, shown on the contract card before signing.
  - **Logisticiens** add 2 % capacity per rank on top of 8 % faster loading (the status line shows the hours they save),
    and cut port dues by 25 % at rank 3.
  - **Combattants** put up razor wire themselves at rank 2 (the yard no longer sells wire to a ship that has it), and at
    rank 3 every repelled pirate attack earns an insurers' bonus worth 60 % of the looting it prevented.
- **Your ships in port become a tag in the port's name:** a pill in your company colour with the ship count and the
  badge of its most urgent activity (waiting for orders, held, at work, departure planned, laid up). Each rival with
  ships in that port adds a smaller pill in its colour, at every zoom. Click a tag: one ship opens it, several open the
  port page on its « Navires à quai » list, yours first.
- **Set sail card under the picked city:** after scrolling the city list, the « Cap sur … » card and its « Appareiller »
  button open right under the city you clicked, and follow when you pick another.
- **Speed slider on the Contracts tab:** every contract's days, costs, profit and late risk follow it, and « Accepter »
  plans the departure at that speed.

### Fixes

- **Docked ships drawn far from their port.** Symptom: zoomed out, Rotterdam's ships sat off Norway and Singapore's in
  the South China Sea. Cause: a docked ship was drawn on the nearest stretch of water wide enough for its hull. Guard:
  docked ships are no longer drawn on the water at all; they are the tag in the port's name, which label placement
  always keeps.
- **Accepting a contract ignored the speed you wanted.** Symptom: « Accepter » always planned the departure at service
  speed, and a loading ship's « Modifier le départ » slider reset to it. Cause: the Contracts tab had no speed of its
  own. Guard: the tab and Appareiller share one per-ship speed (`speedControl`, `app.form.speed`).
- **Bargain and dubious lots ignored bigger holds.** Symptom: a ship built with the bigger-holds option could not buy a
  full hold of a lot. Cause: the purchase cap used the model's base capacity. Guard: lots use `shipDwt` like every
  other cargo.

## v0.027 (bundle 27)

### New

- **« En ce moment » in the top bar:** the scrolling news line is gone. One still chip for each thing in effect that
  changes your business (a closed Suez or a Panama draught limit, dock strikes, the refinery crisis, ice, a world event
  while its story lasts): an icon and a word or two, green arrows when it pays you, red when it costs you, the days
  left when the end is known, and a red edge with the count of your ships it touches. Hover for the details and « Pour
  vous ». A teal diamond marks a chip under 3 days old; with nothing going on it reads « 🌊 Mer calme ».
- **The newspaper, « Le Perroquet bourré »** ("The Drunken Parrot" in English): « La une » puts the latest world event
  of the last 90 days on the front page with its picture and « Pour vous », then Rivals, Markets and In brief.
  Opportunities and port-by-port ice dates stay off the front page; « Archives » keeps the full list. A teal diamond
  on its rail button means news since you last opened it.
- **Closed canal warning:** a closed canal on the route of one of your ships at sea now shows in the important
  notifications.
- **Emergency aid calls stay open 3 to 5 weeks** (they vanished after 6 days), and the delivery clock starts when your
  ship signs, so signing late no longer means arriving late. The aid card lists only the ships that can reach a
  departure port before the call closes.
- **Map ships start in side view again** for new players (the easiest to read). Three-quarter and From above stay in
  ☰ → Display → Ships on the map, and a view you already picked is kept.

### Fixes

- **Emergency aid was out of reach.** Symptom: aid calls disappeared within days, and a ship signing a few days after
  the disaster was already late (no virtue, a penalty and a trust slip). Cause: the call kept its 6-day life when the
  2026-12-01 pass made every other opportunity last longer, and its delivery deadline was fixed at the disaster, while
  a typical aid trip takes 6 to 16 days. Guard: the call lasts 21–35 days like bargain lots (`CHARITY.days`), the
  deadline is set at signing (`charity.leg`), and the card hides ships that cannot sign in time.

## v0.026 (bundle 26)

### New

- **The bank gives you time:** time stops as soon as your cash falls under 100 k$, and after any money blow (fine,
  seizure, sinking, oil spill, bank notice) it stays stopped until you press ▶ yourself. Below the overdraft limit the
  bank first draws on your unused credit line, then gives you 14 days' notice (countdown in the important
  notifications) before it seizes a ship, the cheapest empty one first. Computer rivals keep the old rule.
- **Bank seizure scene:** when the bank does take a ship, the banker snaps its file shut on the quay and your real ship,
  turned grey, sails off without you while the crew stays behind with their kit bags.
- **Trade report:** selling a trade cargo opens a receipt like a contract collection: bought, aimed at departure, the
  target's price today, the sale, then a verdict seal from « Nez bouché » to « Flair de génie ». At sea, the Voyage tab
  shows the target's price since departure. ☰ → Scenes brings back the one-click sale.
- **Cash in hand, no receipt:** a delivered hidden parcel pays on a greasy scrap of paper you burn after pocketing the
  cash; a dark job pays in a kraft envelope. Display only, the money is the same. ☰ → Scenes brings back the toast.
- **Crew advice:** Mécaniciens experts say whether to refuel here (against the price at the destination, with the world
  fuel trend) and, at level 3, can fill the tank automatically when it's a good deal. Spécialistes de l'entretien say
  whether to repair here and list the best yards within reach with a « Y aller » button, never sending a worn ship
  where it would arrive under the inspection line; at level 3 every repair takes at most 12 hours.
- **Takeovers by size:** a rival can be bought in one move once you are worth 2.5 times as much, from office level 5,
  one buyout a year, at its net worth plus 15 % to 35 % depending on your trust. Blacklisted companies stay out of
  takeovers both ways. The Rivals tab shows a size gauge per rival; a rival's first offer on you plays an office scene
  with its share certificate (☰ → Scenes → Offre de rachat).
- **« Seul maître à bord » in three steps:** buy or ruin one rival, be worth more than all the rivals left together,
  then keep that lead 24 months (everyone is warned when the clock starts, at 6 and at 17 months; the clock restarts
  if the lead is lost). Eliminating every rival still wins at once. A bought company reads « rachetée » in the
  standings.
- **Fragile coasts:** a tanker spill now closes the port only to the polluter's own tankers; a foreign tanker's spill
  leaves the port open.
- **Green cities** get electric ships two years ahead of everyone else (earlier option, bigger ships, longer battery).
- **Ships facing their heading:** ☰ → Display → Ships on the map offers Side view, Three-quarter (new default, 8
  headings) or From above (16 headings). The wake shows each ship's pace (short and pale when economical, long with a
  bow wave at full speed), and old, worn or damaged ships trail black smoke.

### Fixes

- **The bank sold a ship before you could react.** Symptom: a fine with its scene pushed the company deep into
  overdraft and, a second after the scene closed, the bank seized and sold a ship (one was hours from selling a 10 M$
  cargo, lost with it). Cause: closing a scene restarted time at the default speed, and the daily bank check seized
  the cheapest ship the first day past the limit, ignoring the unused credit line and skipping the banker's warning
  when a fine jumped straight past it. Guard: money blows hold time until the player restarts it, the bank draws on
  the credit line first and gives 14 days' notice before any seizure, and cash under 100 k$ stops time.
- **Overlapping destinations in Set sail.** Symptom: rows with an « embargo » badge pushed distance and price into each
  other, « nouveau port » was clipped and Vladivostok's badges landed in the flag column. Cause: the v0.025 buy dialog's
  destination table reused the Set sail rows' class, so its five-column grid overrode them and undid the v0.024 fix.
  Guard: Set sail rows have their own class (`.sail-dest`, aligned columns, extra badges on a second line), and the
  architecture doc says never to reuse `.dest-row` there.

## v0.025 (bundle 25)

### New

- **Three new map styles** in ☰ → Display → Map style (Classic stays the default): **Fine pixel** (small pixels, one
  colour per land type, shaded by relief), **Cut paper** (stacked paper sheets, land as raised card casting its shadow on
  the sea) and **Political** (one colour per country, alliance members share a tone family, the four embargoed countries
  in grey, disputed territories neutral). A colour key sits under the map style row.
- **Price trends instead of arrival prices:** every trade screen now prices a sale at today's price at the destination
  and says how much that good usually moves before arrival. The Vieux briscards crew's level 3 adds ▲ probably higher /
  ▼ probably lower next to each destination.
- **New sounds:** trust going down plays two longer, lower crow caws; a new opportunity plays the rising cymbal and first
  hit of a news jingle instead of the paper slide.
- **Discreet offers heading:** the smuggler seal replaces the 🤫 face at the bottom of a ship's Contracts tab.
- **French wording:** the yard survey is now « Inspection au chantier » (« Inspection imposée par les autorités » when the
  inspectors order it). Older saves load unchanged.

### Fixes

- **Impossible prospecting leads.** Symptom: a prospecting lead could reserve a cargo for a ship that could never carry
  it (3,400 t of steel from Dubai to Houston for a Caboteur, far beyond its fuel range). Family-first contracts and the
  starting contracts could do the same. Cause: these contracts were drawn for the ship type, checking holds and draught
  but never fuel range, and a contract's cargo cannot stop on the way. Guard: they only pick destinations the ship can
  reach in one leg at service speed (the same rule as the Contracts tab's « Out of range »); prospecting also needs the
  lead port itself in reach and never picks a shipper holding a grudge.

## v0.024 (bundle 24)

### New

- **Calmer end credits:** the scene extracts no longer carry the scene's name (only your company's figures caption the
  first few); each one fades in, drifts slowly upward and fades out. No drift with animations off.
- **End credits are a reward:** the title screen's « 🎬 End credits » link appears once you have finished a game (victory or
  time limit). The credits after a finished game still play as before.

### Fixes

- **Squashed destination row in Set sail.** Symptom: a destination with many tags (embargo, lead, contracts, freight
  estimate) shrank its port name to one letter, stacked the distance on four lines and pushed the last tags past the
  panel's edge, whatever the panel width or interface size. Cause: the destination row was one line that could not
  wrap, so the name and distance were the first to shrink. Guard: the destination row now wraps; the port name and
  distance stay whole and the extra tags go to a second line, aligned right.

## v0.023 (bundle 23)

### New

- **New text font:** Saira, shipped with the game (same look on every computer), for plain text, numbers, buttons,
  tabs and the map's port and country names. Titles and names stay in Stardos Stencil.
- **Calmer opportunities:** half as many city tenders, bargain lots and dubious lots, each open about twice as long
  (tenders 6 to 10 weeks, bargain lots 3 to 5 weeks, dubious lots 2 to 3 weeks). Quantities and prices are unchanged.
- **Ship routes at night:** with real-time night on, dashed routes get a cream rim on the night side of the map.
- **Save dialog:** each slot shows its in-game date and companies (empty slots read "empty"), in Save and in Load.
- **Tablets:** a long press stands in for the mouse hover (port status tags, contract and destination routes); an
  opportunity card opens with a tap, office honours show their card on a tap. Mouse play is unchanged.
- **Ship sheet:** the blue « ⚓ Docked in … » status badge sits on the cargo row again; Orders chips get their own row.

### Fixes

- **Ship names flickered.** Symptom: on the ship sheet and the opportunity cards, the ship's name (and the status
  pill next to it) jumped about every second. Cause: the pass that wraps ship and city names in their stencil span
  waited for the next frame, so every panel refresh painted one frame of bare names first. Guard: the pass now runs
  inside its observer callback, before paint, after the translation pass.
- **Docked ships hopped while dragging the map.** Symptom: a docked ship jumped back and forth between two spots as
  the map was dragged. Cause: the land mask used to find a water spot was snapped to the screen's pixel grid, so each
  pixel of drag could flip a borderline spot between land and sea (and anything off screen counted as sea). Guard:
  the mask's cells are anchored to the world and reach past the screen edge by the dock spots' reach.

## v0.022 (bundle 22)

### New

- **Every port has a home perk.** The 36 ports that had none now get one, and the weakest on paper get a bigger
  version: Grade-A goods (flagship goods bought at home sell +10 %, +15 % big, on the market and to tenders), La Mafia
  (papers rewritten at home are never traced, half price in the big version), Seafaring nation (crews learn +25 %
  faster, +50 % in Vladivostok), Tender insider (city tenders seen 3 days early, 5 big), National yard (order new ships
  at home, delivered 25 % sooner, 40 % big, two-year warranty) and Green city (useful goods from or to home earn ×2
  virtue, ×3 big). Perks apply to the home company only, follow the head office and never stack.
- **Winter ports:** contracts from or to a winter port pay the home company +30 % (+50 % in the five Arctic ports), not
  stacked with the end-of-season premium. Hamburg and Gdańsk are no longer winter ports. The ice-class hull no longer
  costs extra fuel. Rivals follow their home perk (green city → virtuous, national yard → builder).
- **Easier home-port picker:** five starter ports on top, then a folding list by continent and region; flags shown as
  three scales, terminals as chips, a chip for every perk.
- **Simpler screens for new players:** contracts this ship can take come first, the others fold under "Out of this
  ship's reach" with their reason; the ship's status is a pill next to its name and the Orders row only shows unlocked
  modes; fewer tags on contract cards (one 💚 tag for virtue and image); crew levels moved to the Crew tab; specs and
  equipment to fit are folded; a "No embargoed ports" filter in Trade; the broker shows what you can afford first, with
  the alert behind a 🔔 button; shippers list your rivals' loyal shippers; the quarterly report and the advanced help
  topics are folded; opportunity cards none of your ships can serve are greyed and sorted last.
- **☰ → Scènes: world events** can be shown as a news line instead of a scene (no pause).
- **Voyage cost in Set sail:** each destination shows its cost, and the "Cap sur…" card gives the trip cost (fuel,
  tolls, port dues, icebreaker, wear on hover) and, apart, the crew and fixed costs paid even at the quay.
- **Ships grow with the map zoom:** their pixels double then triple as you zoom in, at sea and docked.
- **Smooth zoom on the painted and pixel maps:** tiles are painted in the background and swapped in all at once, like
  an online map, so zooming no longer repaints in patches.
- **New sounds:** an eagle's cry when trust rises, two crow caws when it falls, and a light paper slide for
  opportunities, instead of the heartbeat and cello plucks.

### Fixes

- **Buying and reselling on the spot paid.** Symptom: a bargain lot, a dubious lot in its own port, the family-first
  discount or a tender in an exporting port could be bought and sold back in the same port for a profit, again and
  again, and each lot purchase gave +1 trust. Cause: the sale price in the loading port ignored what had just been
  paid. Now cargo sold where it was loaded is bought back at no more than its cost (a wrong purchase can still be
  undone for the handling fees), with no tender share, lender record or trade honours, and a lot's trust comes once
  per company. Guard: `quoteSale` caps a buy-back (`cargo.boughtAt`), `lot.trusted`.
- **The Crew tab printed "null"** for crews with under 60 days at sea. Cause: the captain card returned nothing and
  was appended as is. Guard: the card is only appended when it exists.

## v0.021 (bundle 21)

### New

- **A "real" deal has its own scene.** Before the dark-job window, with Illustrations on, a black car brings the gang
  boss and three goons to your ship's gangway at night; the captain pictures a small parcel, then a big truck rolls in.
  The discreet-parcel window and the dark-job window now show the crew's smuggler picture next to the text.
- **Standing orders renamed:** Joueur à la barre · ↻ Ligne régulière · 🧭 Capitaine à la barre ("Take the helm back"
  to cancel the captain). The Orders row also shows what is in the holds ("À bord : 🌾 3 000 t" or "vide").
- **Click a city's name on the map** (flag, name or status lines) to open its panel, like its dot. The cursor shows it.
- **Informant icon:** a small dock rat replaces the ear.
- **Map ice:** seasonal ice is a white snowfield with drifts and rows of pressure ridges, cut cleanly by the coast,
  dimmed at night, on all three map styles; no waves on it. It is also cheaper to draw.
- **Docs:** the whole documentation was checked against the game and brought up to date.

### Fixes

- **Detained ships could not be repaired further.** Symptom: the ship sheet said "Remise en état exigée" but locked the
  repair buttons as "opération en cours", so it looked like you were told to repair and then blocked. Cause: any busy
  ship refused repairs, including one held by inspectors whose required repair was already paid and under way. Now
  both tabs say the required repair is paid and in progress, and you can order more (70 / 85 / 100 %) at the normal
  yard price and time, which extends the detention; selling as is still refunds the unused share. Guard: `repair`
  accepts a held ship only through `heldForRepair` and quotes from the inspectors' target (`repairQuote`).

## v0.020 (bundle 20)

### New

- **The office scenes have their sounds.** A promotion now plays a freight elevator cut to the animation: a clank as
  the cabin leaves, the motor, a clunk on arrival at the new floor and the gate opening. The blacklist departure board
  plays split-flap tiles under a dark music cue whose last hit lands as the final tiles turn. With Illustrations off,
  the notice keeps its old sounds (cash register, dull thud).
- **Credits:** the three source sounds (Pixabay) are listed in the end credits.

## v0.019 (bundle 19)

### New

- **Fragile coasts replace the green reef zones.** Twelve ports have a fragile coast: Le Havre, Marseille, Genoa,
  Piraeus, Gdańsk, Yokohama, Auckland, Cartagena, Valdez, Churchill, Sabetta and Prudhoe Bay. An oil spill within
  150 nm of one of them costs virtue −30 and a clean-up bill ×3, and the city closes its port for a year to tankers
  without a reinforced hull (no departure there, no contract from or to it, no purchase there; ships already under way
  and contracts signed before still go through). All of it shows before deciding: contract card, departure line, port
  card ("Côte fragile"), important notifications for anyone owning a tanker that could be turned away, and the map.
  Spills near ordinary coasts and at sea are unchanged; the worst case shown at departure is now the near-coast case.
  Rivals follow the same rules.
- **An outside tanker's spill:** about once every four years, a world event closes a random fragile port the same way
  (nobody loses virtue), with the oil spill scene on a neutral hull. This adds a daily random draw, so a seed plays
  differently from v0.018.
- **Your own spill, said plainly:** the owner's message now says which ship caused it, off which fragile coast, the
  clean-up and who pays, the virtue lost, that your own unreinforced tankers are turned away too and that a
  reinforced hull lets you back in; the scene shows the figures in boxes.
- **Rewritten papers:** in any shady port, the local gang renames a ship stamped by the embargo and puts it under a
  flag of convenience: a third of the fine at stake (at least 100 k$), 2 days at the quay, a new name of your choice.
  The IMO number never changes: until the original mark ends, each call in a sanctions-enforcing port has a 5 % chance
  of tracing it (fine ×1.5, ship held 5 to 10 days, virtue −10, stamp back). The stamp gets a paper strip reading
  "Totalement réglo !", with the risk on hover, a departure line and an important notification while sailing to an
  enforcing port. New trade with an embargoed country makes the papers fall off. Regular lines call you when the risk
  appears; shadow rivals buy papers too.
- **Port statuses underlined on the map:** frozen (blue), embargo (red), fragile coast (green), hostile gang (black),
  dock strike (mustard) and spill ban (slate grey) each draw a thin solid line under the city's flag and name, stacked flush
  when a port has several. Hovering the name or dot shows one tag per status with its marker (snowflake, scales, coral,
  fedora, picket sign, oiled seagull); the details stay on the port's page, which now also lists ice and a gang
  grudge. This replaces the ❄, ⚠ and ☣ glyphs, the "grève" pill and the ⚖ before embargoed names; a port with a status
  always keeps its name on the map.
- **Oiled seagull 🐦** in the icon set, for the spill ban in the port card and the important notifications.

## v0.018 (bundle 18)

### New

- **Map styles:** two new looks for the map in ☰ → Affichage → Style de carte. Peinte is a sea chart (depth in flat
  bands, a water line off the coasts, cream land with a relief wash, paper grain, compass rose); Pixel draws the world
  in dithered flat colours with foam on the coasts and pixel wave crests. Classique stays the default. Only the ground
  changes: ports, names, zones, ice, routes, ships and the night stay as they were. Textures from NASA Blue Marble
  (public domain), credited in the end credits.
- **New office level scene:** an elevator ride. The old room slides down a floor per level gained (passing the rooms
  in between on a jump), the new room comes down from above, a brass floor dial lights the new level, then confetti.
  It replaces the scaffolding wipe and its gold stars (gold belongs to reputation).
- **Blacklist scene:** when a company lands on the international blacklist, its office flips tile by tile into its
  blacklisted version, like a departure board, with the notice and **Compris** underneath. With scenes off, the old
  notice window stays. Both office scenes have a sound slot for their own music; until it is filled they keep the
  current sounds (cash register, dull thud).
- **🎬 Scènes tab in the ☰ menu:** the scene switches (Illustrations, rival ships, crew points, broker alerts) move
  from Affichage to their own tab. With Illustrations off, the rows below it are greyed, since every scene is off.
  Affichage's "Interface" row is now called "Taille".

### Changed

- **Crew point scene redrawn:** a close-up of your own ship's deck in its livery, the crew lined up by level like the
  Escale portraits (deckhands, then the officer, the chief engineer, and the old hands at nightfall). The captain pins
  a medal on the first one, a hard hat flies, the funnel whistle blows steam. No gold star any more.
- **Cargo disputes are called what they are:** a shipper contesting the cargo's condition always does it in bad faith
  (real damage is the separate reserves line). The receipt now says the cargo was delivered intact and tags the line
  **abusif** in red; the contract's dispute tooltip and the denounce window say so too. No odds or amounts change.

### Bug fixes

- **Ultra-wide screens (32:9): map stuck zoomed in.** On a 3840 × 1080 screen the map could not zoom out past 85° N to
  about 15° S, so Cape Town, Santos, Buenos Aires and Australia always needed dragging. Cause: the zoom-out limit made
  one world fill the screen width. Now the whole world height always fits and the world repeats at the sides like an
  online map. Guard: the zoom-out limit is set by the height, and everything drawn at a point of the world goes through
  one helper (`eachCopy`) that draws each visible copy; usual screens are unchanged (one copy).
- **Ultra-wide screens: contracts pushed off the screen.** The side panel could be dragged to about 3,300 px wide, the
  ship picture grew with it and pushed the contracts below the screen, and the width was remembered. Cause: the
  panel's drag limit and the picture followed the screen width. Guard: the panel can't be wider than on a 16:9 screen
  of the same height, and a saved width beyond that is cut back on load.
- **Every shipper showed five gold stars.** The icon font draws ★ in gold whatever the text colour, so empty stars
  looked full. Empty stars are now greyed, so a 2/5 shipper reads 2/5. Guard: the grey comes from a filter, which the
  icon font cannot override.
- **Receipt amounts wrapped onto two lines** on narrow panels; they now stay on one line.

## v0.017 (bundle 17)

### New

- **Destination board in the buy window:** buying a cargo now shows every importing port this ship can reach, not
  just the best eight in a drop-down. One row per port with its flag, 📣 (city tender) and ⚖ (embargo) tags, a result
  bar (green gain or red loss from a zero line), the sailing days and the expected result. Sort by result, duration or
  name (kept for the session); picking a row updates the sale line and the buyers' loan.
- **Secret file for dark jobs:** while nobody knows about your dark jobs, their infamy goes into a secret file that
  does not touch your trust and virtue caps. The first dark cargo found by customs makes the whole file public at
  once (with a press scandal); it also comes out by itself when your infamy reaches the blacklist line (80). From then
  on every new job counts at once. The blacklist, its warning at 60 and "Le Juste" still count the secret file, so the
  blacklist and the shadow victory come at the same total as before. Only you see your file: on the dark-job offer,
  the ship's risk lines, Office → Compagnie, the Guide and the shadow victory page. A takeover does not pass the
  target's secret file to the buyer.
- **Virtue in the quarterly report:** the quarterly trust report becomes the "Rapport du trimestre": next to each
  company's trust, its virtue, its change over the quarter and the cause that weighed most. The quarter's toast shows
  both scores (📋 🤝 ▲ · 💚 ▼).
- **Crew point scene:** when one of your crews earns an experience point, a pixel scene shows the captain pinning a
  medal on the crew lined up on deck, with a "Choisir la spécialité" button that opens the ship's Crew tab. It stops
  the clock like other scenes. A "Ne plus montrer ces scènes" box on the scene, or ☰ → Affichage → Points d'équipage,
  turns it into a news line item only. Every point your crews earn now also passes in the news line.
- **Broker alert scene:** when the broker finds a ship matching one of your alerts, a quay scene shows the listed ship
  with a blank for-sale board and a price tag, and the broker running up with a bell. "Voir l'annonce" opens the
  listing. Its "Ne plus montrer ces scènes" box, or ☰ → Affichage → Alertes du courtier, brings back the old
  notification with **Voir** (an alert is private, so it never goes to the public news line).

### Changed

- **Ice outline on the map:** frozen seasonal ports and the Northern Sea Route in winter now have an ice-blue outline
  on a white frost rim along their edge with open sea (never along a coast), so the ice reads at a glance.
- **Opportunity sound:** city tenders, bargain lots, ship auctions and prospecting leads now play their own cello
  plucks instead of the bell.
- **Trust going down** plays two falling cello plucks instead of the slamming door. Both new sounds were made by the
  author with Suno; the end credits list them.
- **New news marker:** news less than three days old in the top bar's news line is marked with a teal diamond (and
  the 📰 tag glints teal) instead of a brass dot.
- **Broker in the purchase scene** wears a darker grey suit with a white collar, so he stands out from the quay.

### Bug fixes

- None in this release.

## v0.016 (bundle 16)

### New

- **News line in the top bar:** the last six news items glide from right to left in the middle of the top bar. A
  brass dot marks news less than three days old, the 📰 tag glints when one arrives, hovering pauses the line and a
  click opens the Journal. With ☰ → Animations off, the latest item stays still. It replaces the news pill on the map,
  and world events and muted rival-ship announcements no longer pop a 📰 bubble (the line shows them).
- **Real-time night on the map:** an option, off by default (☰ → Affichage → Nuit à l'heure réelle). The night
  follows your computer's clock, not game time: a veil over sea and land, warm port lights. Decoration only.
- **Waves:** small waves appear and fade on the open sea, never near a coast, while ☰ → Animations is on.
- **Port plaque:** the port panel shows a backlit drawing right after the port's name, in the intro's sunset colours:
  its size on the left (from a lighthouse to a city of towers) and its shipyard in the corner (sparks mean repairs).
  It replaces the Size and Shipyard tiles; the words show on hover.
- **"Searched, nothing found!" scene:** when a coast guard patrol searches one of your ships and leaves empty-handed,
  a short scene shows the patrol boat, then the crew laughing at the rail. It follows ☰ → Illustrations.
- **Three new legend records** you go after, in place of three that grew with fleet size (Le mois du siècle, Le géant
  du fret, Les loups de mer, now retired; an old game no longer counts them):
  - L'ami des villes: 20 city tenders won. A tender counts, when it closes, for the company that delivered the most
    into it (at least 25 % of the quantity).
  - Le coup de l'année: 20 M$ profit on one laden voyage (freight or trade margin, minus fuel, port, canal and
    icebreaker fees). Dark jobs, emergency aid and embargoed countries don't count.
  - Le brise-glace: 30 laden voyages to or from the four seasonal ice ports.
  Each has its own trophy on the office shelf (a key to the city, a sealed bill of lading on coins, an icebreaker).
- **Rivals make mistakes, by difficulty:** on Easy a rival misses a smart move 40 % of the time, on Normal 20 %, on
  Hard never. A miss means taking the second-best freight, replacing its oldest ship 180 days late, or letting an
  attack on it through without parrying.
- **A wider office:** the Office panel opens wider (and remembers its own width), and every level spreads out with one
  new piece: a workbench and tool board, a chart corner, a drinks sideboard, a floor-to-ceiling aquarium (with a shark
  when blacklisted). Deed medals lie in a sloped vitrine, each case has its plaque (Hauts faits, Trophées, Méfaits),
  trophies and misdeeds are drawn smooth so they stand out, and hovering any of them shows a card with the drawing,
  its name and its line. Every level has its blacklisted version.

### Changed

- **Port dots:** ports are now cream dots ringed in ink, with no colour (never mistaken for a company). They grow with
  the port's size, giant ports get a second ring, and big ports' names are a little larger and bolder.
- **☰ menu in tabs:** ⚓ Partie (save, load, export, auto-pause, parcel offers), 👁 Affichage (interface size,
  animations, ship pixels, real-time night, event scenes, rival ship scenes), 🔊 Son (the four volume sliders, right in
  the menu) and 📖 Aide (how to play, guided tour). The language button sits in the corner. Settings switch in place
  and the menu stays open.
- **Pioneer rivals** show ✨ instead of ⚡ (⚡ is the electric ship).
- **Rivals renew before a yard survey:** a rival at its fleet cap now replaces a ship as soon as its survey window
  opens if the ship would reach its renewal age before the survey date, instead of paying for a survey and selling the
  ship soon after.

### Bug fixes

- **Storm labels on the map could show a fraction for the force** outside the tropics.
  - Cause: a storm's force decays by fractions once it leaves the tropics, and the label printed the raw value.
  - Guard: both storm drawings round the force before showing it (`map.js`).

## v0.015 (bundle 15)

### New

- **Crew portraits:** the seven crew skills, the captain and the four crew levels now have their own pictures, dark
  silhouettes doing the job against a dusk sky (the intro's colours). Each one sits in a large slot on the left of its
  card: skill cards and the captain (Ship → Équipage), the Vieux briscards advice card (Contracts tab) and the crew
  level cards (Escale tab). Card titles show the name only. No numbers or rules change.
- **Rival ship scenes can be turned off:** the "a rival launches a ship" scene has a "Ne plus montrer ces scènes"
  checkbox. Ticked, these announcements arrive as a 📰 news line instead. The ☰ menu line "Navires des concurrents :
  scène / nouvelle" turns the scene back on. It is a setting of the device, like Illustrations.

### Changed

- **One yard survey reminder:** the important notifications now remind you once, 60 days before a yard survey or a
  major refit (it used to be 90 and 30 days). The reminder offers selling the ship first and shows its sale value
  today. The overdue line also ends with "or sell it". The ship sheet's survey line turns orange 30 days before the
  date. Rivals and ships under standing orders still head for a yard 30 days ahead, as before (`SURVEY.remind`,
  `SURVEY.sail`).

### Bug fixes

- **A notification could come back as unread when only the unit of its amount changed.** For example, a sale value
  moving from "998 k$" to "1 M$" would have made the survey reminder look new again.
  - Cause: the key that remembers read notifications stripped the digits but kept the unit letters (k, M, Md).
  - Guard: the key now drops money units too (`alertKey` in `ui/alerts.js`), for every notification. After the update,
    notifications showing an amount may appear unread once in a saved game.

## v0.014 (bundle 14)

### New

- **Rivals have a play style:** each rival company now plays one of six styles, shown in one line on its card
  (Victory → Rivals): 🏛 Vieille maison (old firm, prudent), 🎲 Flambeur (gambler, heavy debt), ⚡ Pionnier (new and
  electric ships), 🔩 Ferrailleur (old cheap hulls), ⛰ Armateur de géants (giant ships) and ⚔ Requin (shark: attacks and
  takeovers). Styles fit each rival's leaning, and no two rivals share one while another is free.
- **Rivals renew their fleets:** at their fleet cap, rivals now replace their oldest ship with a new build of the same
  family and sell the old one at delivery. Their fleets stay young (about 5 to 9 years old after ten years instead of
  25 to 30), so they also earn the new-ship trust bonuses. They start a little slower and finish stronger.

### Changed

- **La Mafia looks the part:** the Mafia section of the port sheet and its three confirm boxes (pirates, officials,
  sabotage) open dark, in plum, cream and gold, with a red top edge as a risk signal.
- **Tonnage records are harder:** Le mois du siècle needs 1.4 Mt in 30 days (was 1.1), Le géant du fret 55 Mt (was 45).
  Modern rival fleets reached both too early and the legend victory won almost every rivals-only game.

- **What's yours stands out:** installed equipment, the crew level aboard, learned crew skills and your insurance plan
  share one look (green frame, filled "✓" tag). Equipment you don't have is a pale dashed card; switched-off
  gear has a grey frame and gear being fitted a teal one.
- **News after a parcel delivery:** the news story no longer says your parcel may be behind it. You get the news
  alone, and it's up to you to make the connection.

### Bug fixes

- **Traded cargo bounced between two ports forever.** A rival (or a ship under the captain's choice) could carry a
  trade cargo back and forth between two ports without ever selling it.
  - Cause: the best-outlet pick was symmetric, so two ports whose expected arrival prices beat each other kept
    sending the cargo to the other one.
  - Guard: a cargo now remembers the ports it left (`cargo.passed`), never goes back to one of them or to where it was
    bought, and is sold where it lands after two moves (`OUTLET_HOPS`).
- **Rival fleets aged to about 30 years and never bought new ships.**
  - Cause: the daily AI returned at its fleet cap before reaching the new-build branch, so cash piled up idle.
  - Guard: fleet renewal (`aiNewBuild`, `AI_RENEW` in `sim/ai.js`) runs at the cap, checked on 16 rivals-only games
    (fleet age and new builds per rival, see PR #60).

## v0.013 (bundle 13)

### New

- **Yard surveys:** every five years from its build date a ship needs a survey in a port with a repair yard, up to six
  months early. The price grows with age (about 0.5 % of a new ship's price at 5 years, 3.5 % at 20), one to two
  weeks in the yard. Reminders arrive in the important notifications three months and one month ahead; the next date
  shows on the ship sheet, the Port call tab and every broker card. An overdue ship is refused by shippers (no
  contracts, no trade) until it is surveyed.
- **End-of-life refit:** at the end of its design life (25 years for most models) the survey becomes a major refit,
  repairs to 90 % included, one month in a large yard. Or sell the ship.
- **Certificate of convenience:** in embargoed countries, a fake survey certificate costs a third of the price and
  takes one day, at a small cost in virtue. Strict ports may find it (15 % per call, shown before sailing): detention
  while a real survey is done at a premium, a fine and lost trust.
- Starter ships come freshly surveyed (first survey in two years at the earliest); saved games get six months before
  any survey falls due. Rivals, regular lines and the captain's choice handle surveys themselves; the captain calls
  you a month before a refit, because refitting or selling is your decision.

### Bug fixes

- **A small event restarted time while a ship was waiting for orders.** A discreet parcel delivered at the same
  moment a ship became free played its little scene, and closing it set time running again with the ship still
  idle at the quay.
  - Cause: every scene or window that opened by itself restarted time when it closed, without checking for ships
    waiting for orders.
  - Guard: the scene queue now asks the same count as the auto-resume (`awaitingOrders` in `main.js`): with
    auto-pause on, no window restarts time while any ship waits for orders; time restarts when the last one gets
    them (or when you press play yourself). Ships under standing orders don't count, as before.

## v0.012 (bundle 12)

### New

- **Technology race:** every 1 January from 2028 the yards show a new step, presented in a short ship show. A ship
  keeps the generation of its order year for ever: 2028 streamlined hulls (less fuel), 2029 faster engines, 2030
  automatic bunkering with a sealed transponder (no discreet parcels or dark jobs), 2031 rigid sails, 2032 electric
  ships (limited battery range, charging in every port, a rented generator in small ones), 2033 self-repairing
  hulls, then a small gain each year.
- **New ships look their year:** X-bow pale hulls from 2028, wing sails from 2031, electric ships riding on
  hydrofoils, and the small electric coaster hovers on an air cushion.
- **Build options** on new orders: economy engine, uprated engine, enlarged holds, shallow draught, ice class. Every
  new ship comes with **one year of free repairs**.
- **Future goods:** eight new cargoes from 2029 to 2033 (silica sand, data centre containers, metallic glass, wind
  turbine blades, liquid hydrogen, green methanol, mRNA vaccines, grid batteries). Contracts only, better paid
  (× 1.4), and only for ships recent enough ("avenir N" tag).
- **Broker:** alerts on a model with an optional max price; a "borrow X and buy" button when credit covers the gap;
  a greyed button says how much is missing; every price shows its immediate resale value. Starter listings are kept
  30 days for their home company. New builds default to your own country's yard, and you can name the ship.
- **Gauges:** the hull bar marks each threshold (inspections, speed, insurance, storms) and the wear expected on
  arrival; fuel is a graduated tank showing the leg's need and any shortfall. The pump buys just enough for the leg.
- **Trust vs rivals:** trust no longer climbs with fleet size alone. Each on-time delivery pulls it toward a target
  set by your reliability compared with your rivals', plus bonuses for a recent fleet (up to +10) and for future
  contracts delivered on time (up to +8). A **quarterly trust report** (Office → Compagnie) shows who gained the
  shippers' trust.
- **Lighter ship sheet:** the header keeps the picture, condition, fuel and one-line status and risk lines (full text
  on hover). Radar, pros and cons and stat tiles move to the Appareiller tab. Long paragraphs everywhere are cut to
  one line with the detail on hover; decision windows keep their odds on screen.
- **Crew specialty without a pause:** a toast with a "Choisir" button replaces the scene that stopped the game.

### Bug fixes

- **Buying and reselling ships made free money.** Ordering a new ship at home and selling it on delivery made about
  +17 %, and one used listing in five could be resold at once for a profit.
  - Cause: new builds were priced on the square root of the ship index while their value followed the full index,
    the yard and flag aid were lost from the value, and used listings could sit under their resale value.
  - Guard: new builds use the same index as their value, keep the yard factor, and pay back flag aid pro rata if
    sold within 5 years (`NEWBUILD_AID`); listings never sit below value (`LISTING_MARKUP`); every sell button and the
    sale action share `eco.salePrice`.
- **Trust shot up to the cap within about 18 months for every honest company.** Each on-time delivery added trust, so
  gains grew with fleet size.
  - Cause: a flat gain per delivery with no reference to rivals.
  - Guard: the target rule above (`TRUST` in `sim/core.js`, `sim/trust.js`); each gain is a step toward a target, not
    a flat bonus.
- **Two English texts still showed French:** the auction details and "departure cancelled" for lack of range.
  - Cause: texts recomposed at runtime that the code check could not see.
  - Guard: both have English entries, and the English screen sweep (`tools/i18n-screens.mjs`) covers them.

## v0.011 (bundle 11)

### New

- **Opportunity column = world news you can act on:** city tenders 📣, bargain lots 💰, dubious lots 🕴, ship
  auction 🏛, emergency aid ❤ and prospecting leads 📋. Only cards one of your ships can use, most urgent first,
  × closes one. The world never has more than **five** open at once, so the column stays calm.
- **Golden deals are found, not announced:** no card, no toast. The first time one shows on a ship sheet, a short
  coin sound plays and the card blinks. A third of them are **express** ⏰ (fast ship, tight deadline, +15 % pay).
- **Bargain lots 💰:** small lots (1,000–8,000 t) sold below market by a named local trading house, with a reason.
  First come, first served: tick "buy the lot on arrival" when you set sail. Each purchase gives a little trust.
- **Dubious lots 🕴** (shady ports only): no papers, well below market. Buy as is (sells only in a shady port) or
  with rewritten papers (+12 %, sells anywhere, but customs may catch it outside shady ports). The odds and the
  penalty show before you buy and before you sell.
- **Ship auction 🏛** (about once a year): an ownerless ship goes under the hammer. Bid step by step against
  outside buyers; value and instant resale shown. Never another company's ship.
- **Events explain themselves:** every world event says "for you: …". Shortages open tenders with their reason, a
  record harvest opens cereal lots. Serving a tender brings the city's thanks, and a bit of virtue when the city is
  in need.
- **A world that remembers:** each shady port has its own gang, named everywhere. **Marseille is now a shady port**
  (gang « Hauts l'un pique »). Story events close in the news weeks later.
- Fewer city tenders (at most 3 open). The yard discount idea was dropped.

### Bug fixes

- **Ship names repeated or did not fit the company.** New ships could share a name with another ship of the fleet
  or a broker listing, and names ignored the owner's language. Names now follow the owner's language and never
  repeat; bought or absorbed ships get "II", "III" when needed.
  - Cause: new names were checked against ships at sea only, not against broker listings, and a bought listing or
    an absorbed fleet kept its name as is. One French list served every company.
  - Guard: `pickShipName` checks ships, listings and the auction ship; `fleetName` (`sim/core.js`) adds "II", "III"
    inside a fleet; names come from each language's pool (`data/names.js`).
- **AI companies kept a placeholder name.** They are now named after their home city.
- **Aftermath news at empty terminals.** Disaster follow-ups no longer happen at isolated terminals with no town
  (Sabetta, Prudhoe Bay…).
- **A Suez closure ended without explanation.** It now reopens with its own cause in the news.

## v0.010 (bundle 10)

### New

- **Standing orders** (Set sail card, ship's Ordres tab):
  - **↻ Regular line:** the ship shuttles between two ports on its own. It takes the best contract or a trade
    cargo each way and repairs below 60 %. Needs a confirmé crew or better with all 6 XP points.
  - **🧭 Captain's choice:** the captain picks contracts and cargo within limits you set. Needs the vieux briscards
    crew and costs a small daily fee: 3 × one veteran sailor's wage.
  - A ship on orders calls you and waits whenever a risk you did not see appears, the margin turns negative or cash
    runs short. Payments always stay yours to cash in.
- **Fewer interruptions:**
  - No idle stop for ships on orders.
  - No "arrived and unloading" toast; the sound stays.
  - Rivals' tender news only for the tenders you follow.
- **Tab** / Shift+Tab opens the next ship waiting for orders.

### Bug fixes

- **The Encaisser button did nothing on some payments** (v0.009 regression). It happened when a shipper disputed
  the payment and the delivering crew was experienced (level 1 or more). The cash-in window crashed, so the payment
  stayed in the fleet and office lists, even after reloading. Such payments now cash in normally: stuck saves fix
  themselves.
  - Cause: the clean-up removed a small number-formatting helper (`fr`) that the crew changes, merged right after,
    still called in `oddsWords` (`ui/risk.js`).
  - Guard: `tools/code-check.mjs` rule 6 now fails on any call to the removed format helpers.
- **"N for this ship" on the Set sail list over-promised** (older bug). The count included contracts the ship would
  be refused on arrival (trust or shipper requirement, reserved contract, ice class, closed port) or that expire
  before it gets there. It now uses the same rules as the Contracts tab (`checkContract`), plus the expiry date.
- Two duplicate English translation keys removed (`{0}/j`, `coupé`). On screen, "/d" stays as before.
