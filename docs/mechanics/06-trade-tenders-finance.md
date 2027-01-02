# 06 · Trading, city tenders, cargo loans

Files: `actions.quoteBuy/buyCargo/quoteSale/sellCargo`, `sim/trade.js`, `sim/intel.js`, `sim/depot.js` (home-port warehouse),
price model in [04](04-economy-market.md). UI: trade tab of the ship sheet (`ui/panel-ship-trade.js`) (dubious lots too), tender, lot and dubious-lot cards in `ui/opps.js`.
A « ⚖ Sans ports sous embargo » switch on the Trade tab (`embargoFilter`, `app.form.noEmbargo`, for the session; owner's
pick 2026-11-30, a switch since 2027-01-01) leaves embargoed ports out of the suggested destinations and outlets, so a « best destination » is never a
sanctioned port the player did not notice; prices and fines are unchanged and the ports stay on the map.
Quantity: one slider per good (`tradeSlider`), 100 t to a full hold (or the stock); the track shows how far cash,
a cargo loan (best of this port's merchants and the best destination's buyers) and the bank go, grey beyond
(Buy disabled, and one 🔒 line says the sum missing and the most the means allow). The card is a clear tile (owner's pick
2026-12-22): route and arrival, how much dearer it sells there, what the price may do (`trendReason` in `ui/intel.js` when the
crew or the record feels the trend, else « le prix peut bouger »), an embargo risk always, the estimated profit in large; stock and
world price on hover of the price, and pirates on the route (`pirateReason`, ☠, owner's pick 2026-12-22: trading only, contract
cards say nothing). All follow the slider; when the quantity only fits with a cargo loan, the profit shown has its interest and
short-loan fee taken off (« prêt payé », `loanPay`); shortcuts « Max, voyage payé », Max with a loan, Full hold; the last quantity per ship
and good is remembered for the session (`app.form.tradeQty`).
**The voyage is paid first** (owner's pick 2026-12-22): fuel, canals, crew and fixed costs until the sale are taken from the cash
before the goods (`tripCash`). The slider starts at the most that still leaves them (`paidMax`), and so does « Max, voyage payé »
(it replaced « Max comptant », which could leave a ship at the quay with no money for fuel). Past that, a ⛽ line says how much is missing
(`shortCash`; « the ship couldn't leave » only when the credit left can't pay the fuel either) and « Acheter » is no longer the main button: a warning, not a lock.
« ⛽ Plein + max comptant » (owner's pick 2026-12-21, one chip per good, after « Max, voyage payé »; `refuelChip`): the fuel bought
at departure is paid in cash too (`actions.launch`).
One click fills the tank (or battery, 🔋) here in cash at this port's price (`act.buyFuel`, pump sound), then sets that
good's slider to the most the remaining cash pays (« Plein + cale pleine » when the full hold still fits, « Plein
d'abord · cost » when nothing is left to buy in cash, the slider then stays). The title gives the tonnes and the cost.
No chip with a full tank; greyed with the sum when the cash cannot pay the fill.
The buy dialog (`buyDialog`) asks for the target destination (estimate, destination buyers' loan) on an always-open
board (owner's pick, v0.017; it was a drop-down cut at the 8 best): every importer this ship can reach, one row each
with flag, 📣 / ⚖ embargo tags, a result bar (a scale, green gain or red loss from a zero line), sailing days and the
expected result. Sort by result (default), duration or name (`DEST_SORTS`, kept for the session); after a sort change the
chosen row is scrolled into view. The selected row is navy; picking one updates the sale line and the buyers' loan.
Above the buttons: the cash left after the purchase and what the voyage takes before the sale, in red with a plain « Acheter » when it
would end overdrawn; the pirates on the way to that port (`piracyLine`). A destination under embargo asks its question
(`embargoOk`: gain, fine, odds, virtue) before the goods are paid, not at the sale; the answer is kept for that cargo and port, so its
sale does not ask again (`app.form.embargoSaid`, for the session; owner's pick 2026-12-22, rule 1). The ship's next cargo asks anew,
however it came aboard (warehouse, bargain lot).
Prices on the player's screens (owner's pick 2026-12-02): the buy dialog, the per-good « Meilleure destination » line,
the slider and the outlets for cargo on board price the sale at **today's** price there (`quoteSellNow` in
`sim/trade.js`; a tender reached before its deadline counts at its fixed price), not at the price expected on arrival.
The screens say so, with the usual random swing over the trip (`priceSwing(good, days)`: one standard deviation of the
daily world and local steps, about ±9 % in a month for crude or coffee, ±2 % for machines; the buy dialog uses the
chosen destination's days, the outlets list one month). A sale fully covered by a tender says « 📣 Prix fixe ».
`priceSwing(state, good, days)` counts the days of the trip that fall inside an unstable period ([04](04-economy-market.md),
`SHAKEN`) at `k`² times the variance.
**Unstable price warning** (owner's ask 2026-12-31: « we need on trade to give some warning pop up before buying highly
volatile goods like we do for embargo »): while a good is unstable, its trade card says « Prix instable : ±N % d'ici
l'arrivée » (`shakenRisk`, a written risk that is never dropped, cause and end date on hover) in place of « Le prix peut bouger
pendant ces N jours ». Pressing Acheter then asks, after the embargo question and before paying (`shakenOk` in
`ui/panel-ship-kit.js`, the embargo window's look): « Si le prix monte » / « Si le prix baisse » (today's result ± one
standard deviation of the sale not covered by a tender), the share of trips that end at a loss (normal law), today's result,
then the crisis and its end date, « this price moves 3 times more than usual; a contract or a tender pays a fixed price ».
Asked at every purchase of an unstable good, never when a tender or the granary's fixed price covers the whole sale. Calm
goods never ask, so the window stays rare enough to be read (proposal approved by the owner 2026-12-31). The warehouse's « Acheter pour le
stock » rows carry a « prix instable » tag with the same hover (`ui/depot.js`).
Only a crew with Vieux briscards at rank 3 sees the trend (`sellTrend`: expected arrival price from `quoteTradeAt`
vs today's, beyond `TREND_STEP` 1.5 % → ▲ probably higher / ■ probably steady / ▼ probably lower; nothing for a
tender-covered sale), as an arrow on every destination row and outlet (▲ / ▼ only; steady shows nothing there) and in
words on the buy dialog's swing line
(`trendTag` in `ui/intel.js`). Rival AIs and the captain at the helm still decide on `quoteSellAt` (arrival prices).
**Max Mako's price call** (owner's ask 2026-12-31: « buy a goods trader advice that would be able to estimate the trend at
arrival », « The mechanic already doing this is old hands. But having an option to get a clearer picture could be good »; the
trader is Max, « Indeed it's max »): `sim/maxcall.js`, `ui/maxcall.js`. In the buy dialog, under the « ±N % » line, and in the
unstable price window, whoever the player's advisor is: his face, « Max Mako voit venir les prix : ±a % au lieu de ±b % »
and a pay key « 📞 Appeler Max Mako · fee » (greyed when the cash is short). Not shown when a tender or the granary's fixed price
covers the whole sale. The fee: `MAX_CALL.fee` (10 %) of what is at stake, the sale not covered by a tender × `priceSwing`, at
least `MAX_CALL.min` ($10k), rounded to $1k, booked as « divers »: worth it on a big or shaky sale, not on a small calm one.
His answer replaces the « ±N % » line: one line in his voice (« Le prix à Yokohama : de −0,6 % à +5,4 %, capitaine ! Deux fois
sur trois. » then one of three tails, in turn, on what he cannot see: « Une guerre, je ne la vois pas venir ! », « Mais le
journal de demain ? Je ne peux pas encore le lire ! », « Mais une crise peut toujours arriver, alors restez en garde. »; the last two are the owner's words, 2027-01-01), then « Résultat selon Max Mako :
X, entre A et B ». In the unstable window the two columns and the risk of loss follow his range.
How he knows (`ringMax`): the good's coming world steps are drawn early (`market.ahead`, [04](04-economy-market.md)) and the world
then follows them, so what he says is true, not a separate draw. His estimate = the usual drift to arrival (`quoteTradeAt` vs
`quoteTrade`) + the world move he read (with the unstable period already announced) + his own error. His range is `clear` (0.5)
× `priceSwing`, one standard deviation each side: the port's own swing, which he does not read, plus his error make up the rest,
so two trips in three end inside it (checked: 68 % to 75 % on 300 draws per good, no event). His error is kept per company and
good for `keep` (30) days, so a second call does not average it away. A call holds for the day (company, good, departure,
destination): opening the window again shows it free. He cannot see a world event that starts after the call: it still moves
the price. Rivals and the captain at the helm never ring him (they count the risk in their margin, [16](16-ai.md)); the
Vieux briscards keep their free arrow. NOT balance-tested.
After a purchase the panel jumps to the Appareiller tab with the destination chosen in the buy dialog
already set (still editable), scrolled to that city's row with its « Cap sur … » card under it (owner's ask
2026-12-21; until v0.060 the tab opened at its top or where it was last left, the card out of sight; see
`departTab` in [01](01-architecture.md)); while that screen stays open and no departure is given, the loading ship
counts as awaiting orders, so auto-pause time does not restart (`app.tradeHold` in `main.js`).

## Buying (`buyCargo(state, ctx, shipId, good, qty, finance?)`)

Conditions: ship ready in port; the port **exports** the good; no dark cargo; a hold fits and the
port handles it; holds empty or same good (top-up, not on a financed cargo). Qty capped by free
dwt and `buyableStock` (market stock plus an open bargain lot). Price (`quoteBuy`): the bargain-lot part
first, at the lot's fixed price and outside the market (no price impact, no stock taken), then the rest at
`quoteTrade(buy)` (market impact included) × (1 − family discount 5 % at a family home); plus handling cost.
A grade-A home good ([03](03-home-ports.md)) is marked `cargo.grade` and sells for that much more anywhere.
Effects: `applyTrade` on the market part (price up, stock down), `takeLot` on the lot part, cash out
(`achats`), cargo `{good, qty, hold, cost, boughtAt, loan}`, embargo taint (port, and lender port if
embargoed), loading time.

## Selling (`quoteSale` → `sellCargo`)

Sound quantity = qty × (1 − damage); topping up a damaged hold keeps the tonnes already lost (`buyCargo`, 2026-12-29: 100 t more used to make the whole hold sound again). If the port has an open **tender** for that good, the tender
part (`tenderShare`) is paid at the tender price, the rest at market (`quoteTrade(sell)`), the whole × (1 + `cargo.grade`). Old
saves: guaranteed floor. Net = total − handling. Loan repaid from the proceeds (`loanCost`: interest, the
short-loan fee, plus 4 % if sold elsewhere than the promised destination). Effects: `applyTrade`, cash (`negoce`),
tender delivery (trust + clean-goods virtue), loan settled (lender track record +1 if no fee),
embargo taint, honours `onTradeSale`, oil virtue loss, unloading time.

**Grain in the ports of « The empty granary »** (summer challenge, [19](19-trident.md)): a fixed price agreed at departure (`cargo.fixed`, `agreedPrice`)
replaces the market: `quoteSale` returns `fixed`, no `applyTrade`, no reputation cut, no grade. Every estimate of a sale takes it as its last
parameter (`quoteSellAt`, `quoteSellNow`, `sellQuote` in `sim/trade.js`, given by `actions.grainDeal`).

**Low reputation costs honest trade** (owner's picks 2026-12-24, `LOW_RESPECT` in `sim/lowrespect.js`): under 40 of reputation
★ (the lower of trust and virtue, rounded down as on screen), buyers pay 0.5 % less per missing point (5 % per 10 points, 20 %
at 0), tenders included. Each silver star the company holds with a gang, all gang cities added up (`silverStars` in
`sim/gangstars.js`), counts as 3 points of reputation in the buyers' eyes, in every port: the way out of a shadow company. The
story told to the player: the gangs lend their shell companies (« sociétés-écrans »), which sign the papers, and the buyer reads
another name. Only goods bought
**and** sold in ports without an embargo (`honestTrade`; a lifted embargo makes its ports honest again): embargo trade, dubious
lots, buy-backs and old guaranteed prices lose nothing, contracts neither. Same rule for every company. Counted in `quoteSale`
(`cut`, `lost`), in `sellQuote` (so the outlets, the slider, the buy window, the captain and the AI), in `sim/intel.js` and in the
warehouse sale (`quoteDepotSale`). On screen (`ui/lowrespect.js`): a reason on the buy card (« Réputation 22 : vos acheteurs
paient 9 % de moins »), a line with the sum in the buy window, on the cargo card and in the trade report, a tag in the
warehouse, the Reputation tab and the Shadow Fleet page. When the stars make up for the whole loss, the buy window and the cargo
card say so too (« Les sociétés-écrans des gangs signent pour vous : vos acheteurs paient le plein prix »). The trade report's prices and verdict leave it out
(`courseOf` in `sim/trade.js`): they judge the player's flair, the line under them says what the reputation took.

**The gang's share in an embargoed gang city** (owner's picks 2026-12-21, `partnerQuote` in `sim/mafia.js`, rules in
[11](11-grey-black-trade.md) « The partnership »): `quoteSale` returns `gang` { kind 'racket' | 'load', taken, kept } and
its `net` and `profit` are what the company keeps; `sellCargo` books the whole sale as `negoce` and the gang's share as
`discret`, stamps the ship on the whole value and passes the sale to `onPartnerSale` (not a buy-back, not out of the
warehouse). Every estimate of a sale there takes the share off: the outlets and destination rows of the Trade tab, the
slider and the buy window (`partnerCut`), the standing orders, the AI's trade options and `bestOutlet`. A tag
« 🕴 pour le gang » or « 🕴 associé » (`partnerTag` in `ui/mafia.js`) sits on the buy window's destination rows, the best
destination of each buy card and the slider, the outlets and the Set sail list (trade cargo aboard); the sale card and the
sale report window say the share in a line (`gangCutLine`), or the count of sales the gang has seen (`partnerLine`), in a
frame in the Mafia's colours (`.mafia-line`, owner's ask 2026-12-22).

**Buy-back at the loading port** (owner's pick, v0.022): cargo sold in the port where it was loaded
(`cargo.boughtAt`, the last port that filled the hold) is taken back at no more than what was paid for the goods
(`cargo.cost` minus the purchase handling), then the sale handling is paid: a mistaken purchase can be undone for
the two handling fees (plus loan interest), never for a profit. No tender share there, and none of the sale's
side effects (no lender track record, no voyage result for "Le coup de l'année", no `onTradeSale` honours).
`quoteSale` returns `buyBack`; the Trade tab adds a "chargée ici" line under the price. Before, buying and
reselling on the spot paid without risk: bargain lots (6–20 % under the port price, plus trust per click),
dubious lots in their own shady port, the 5 % "family first" discount, and tenders in a port that also exports
the good (25 port–good pairs). The AI and the captain at the helm read the capped price through `quoteSale`, so
`bestOutlet` sends the cargo elsewhere.

Taint on embargo trade happens on buy, on sell, and on contract load/delivery.

## Trade report: aimed price and verdict (owner's pick 2026-12-02)

Trading was less rewarding than cashing a contract: nothing told the player whether the market played for or against
them. Now the price the player aimed at is kept, and the sale is judged against it.
- **Aim** (`aimCargo` in `sim/trade.js`, called by `actions.launch`, human companies only): on the first departure of
  a trade cargo, `cargo.aim = { port, t, unit }`, where `unit` is what the trade screens showed for that port that day:
  `cargoUnitNow` = `quoteSellNow` per sound tonne, a tender counted if still open on arrival, grade-A bonus included.
  A later leg keeps the first aim; a top-up purchase starts a new cargo (`aim: null`) and a new aim at its departure.
- **At sea** (Voyage tab, `tradeAtSea` in `ui/panel-ship-trade.js`): Bought (cost per tonne), Aimed at departure, and the
  aimed port's price today with ▲/▼ since departure. Past move only: the forecast stays the Vieux briscards' trend.
- **Verdict** (`tradeVerdict`, `VERDICT`): sale price per sound tonne (`quoteSale().avg`) against `aim.unit`, five
  steps on the game's rising bars: Nez bouché (−8 % or worse), Pas de veine (−8 to −3 %), Comme prévu (±3 %), Bon flair
  (+3 to +8 %), Flair de génie (+8 % or more). Display only, no effect on the economy. No verdict for a buy-back at the
  loading port, an old cargo with no aim, or a cargo sold entirely at a tender's promised price (`fixed`: "Prix promis").
  Sold elsewhere than aimed, the report also shows the aimed port's price today and says whether the detour paid.
- **Report window** (`ui/salereceipt.js`, built like the contract collection window): « Vendre ici » opens it instead
  of selling at once (it replaces the "sell at a loss?" check); lines arrive one by one, then a round navy-ink seal
  lands with the verdict (bars in green, grey or red; not the red customs stamp, which means a sanction). « Vous recevez » (`quoteSale().received`: sale, handling and
  loan deducted) stands above « Résultat », and both « Vendre » keys show it. The cash
  sound plays on its « Vendre » button, no longer on the card's button (owner's call). « Plus tard » keeps the cargo.
  ☰ → Scènes → « Vente au négoce : bilan / en un clic » goes back to the one-click sale (`KEYS.saleReceipt`). Rewritten
  papers facing customs keep the customs window instead. Automatic sales (standing orders) open nothing.
- **Kept**: the logbook sale line ends with the verdict in brackets; `trip.verdict` (1–5) draws small bars next to the
  voyage's result in the recent-voyages list (`ui/shipresults.js`).

## Open-opportunity cap (`OPPS`, owner's call)

The world never has more than `OPPS.max` = 5 opportunities open at once: live tenders + bargain lots + special jobs of the order of the seas ([10](10-world-events.md)) + dubious lots
+ the open auction + the open cancelled yard order ([07](07-ships-crew-equipment.md)) + emergency-aid groups (one per disaster: `to:charity.t`) + reefs to replant (35 days, until a ship carries the corals: `reefOpen`, the same test as its card, [09](09-sea-risks.md)), prospecting leads excluded
(`openOpps`, `oppsFull`). When it is full, no tender, lot, dubious lot, auction or disaster appears (each roll is
skipped), and an event's asks are cut short (only what was created is announced). Not counted: the order that reopens an
activity and the aid that drives pirates from a port (`relief`, see « Follow-ups »), which have no card. It replaces "+N" and muting in the
column (owner's call: the column is the news of the world).

Flow (owner's pick 2026-12-01, "half as many, twice as long": players felt bombarded): about one new card every 9
days in the world instead of 5 (tenders ≈ 22 days apart, lots ≈ 25, dubious lots ≈ 80, plus the rare auction and
aid), each open about twice as long, so the column holds as many cards as before but alerts half as often. Aid calls
were left at 6 days then; since 2026-12-04 they stay 21–35 days like lots ([10](10-world-events.md)).

## City tenders (`TENDER`, `tradeDaily`)

- 4.5 %/day chance of a new one, about one every 22 days (≤ 3 open; it was 14 % and 4 before bargain lots, then 9 %;
  owner's calls: fewer buying opportunities, then on 2026-12-01 "half as many, twice as long" because players felt
  bombarded). Random port, not embargoed, not seasonal; good = one it imports that some non-embargoed port
  exports; no oil during the refinery crisis.
- Unit price = sell price × `clamp(1 + spread × U(0.6, 1.2), 1.04, 1.3)` (premium follows each good's
  natural spread — the lesson about machines/manufactures in `docs/balance/lessons.md`).
- Qty = lot × U(0.8, 2.0), clamp 3 000–150 000 t; duration 42–70 days (24–42 before 2026-12-01). Always in the news; the card, its sound
  (`opportunity`: tenders, lots, auction and prospecting leads share one sound, not the bell; `sons/opportunite.mp3`,
  « Maritime Alert », 3.2 s, made by the author with Suno, -21 LUFS like the trust sounds (owner's pick 2026-12-08;
  it replaced the news-jingle cymbal of 2026-12-02, the paper slide of 2026-12-01 and, before that, a cello that made
  a mish-mash with the bells and horns); the bell if that file is missing) and rivals' commitment toasts only reach a company with a ship that can carry the good into that port
  (`tenderServable`, `ui/opps.js`). With the sound, and only then, the card arrives as breaking news (owner's pick
  2026-12-09, "the sound is really like breaking news"): the cards below slide down to make room, the card comes in
  from the left under a slanted « FLASH » band in the card's own colour (gold chevrons; cream on a gold prospecting
  lead), the band slides off to the right, a gold sheen crosses the card and its left edge blinks three times; 2.8 s
  in all, matched to the jingle's opening hit. Same for bargain lots, the ship auction and prospecting leads; never
  for aid calls, dubious lots or anything without the sound, and nothing with ☰ → Animations off. Column folded: the
  « Opportunités » button gets the band. `breakingNews` in `ui/opps.js`, called next to `play('opportunity')` in
  `ui/notes-offers.js`; the effect resumes where it was when the column is redrawn.
- **Public date** (`t.pub`, tender insider perk in [03](03-home-ports.md); `t.announced` false until then, kept by the save): the news and the card come at
  `t0 + max(HOME.tenderDays)`; a tender insider sees it `tenderLead` days earlier (`tenderSeen`, `tenderAt(…, company)`).
  (`tenderAhead` = the home lead). The holder of the record « L'ami des villes » is paid `PERKS.tenderPay` (10 %) more on
  the share of a sale that goes into a tender (`tenderPayK` in `quoteSale`, owner's pick 2026-12-20; a one-day lead
  before, [15](15-victories-honours.md)); each company with a lead gets its private note the day it sees
  the tender, once (`t.told`). The record « Tout ce qui flotte » shows price trends (▲ ▼) on every trade line and in
  Markets (`marketTrend`, one month ahead).
- **First come, first served**: deliveries reduce `left`. A ship **commits** as soon as its
  departure toward the tender port with that good is decided (even queued behind loading:
  `commitOnDeparture` in `depart` and `launch`), announced with its ETA, once: sailing at the end of loading says nothing
  more, unless the tonnage has changed. `tenderRoom(t, shipId)` =
  left − every *other* ship's commitment (own fleet included), so two ships don't chase the same lot.
  Commitments are dropped daily if the ship no longer heads there with the good.
- Closed tenders stay visible 5 days. When one closes (full or expired) it counts for the "L'ami des villes" record
  of the company that delivered the most into it (`tender.by`, at least 25 % of the quantity; [15](15-victories-honours.md)).
- **A reason** (owner's design): each tender carries `why` and `thanks` drawn from `TENDER_WHY` per good (a mill
  restocking, a bridge being built…), said in the announcement and on the card ("Pourquoi : …"). A seasonal reason (`season`: the
  holidays, the coal and gas stocks before winter) is only drawn when the tender opens and closes within its months (`TENDER_SEASON`, by the port's
  latitude: no winter in the tropics); another reason covers the rest of the year, and a second call (`thanksAgain`) drops a past season's thanks. A few reasons are a
  city in need (`need`: flour reserves at their lowest, flooded districts, empty markets after a storm; clean goods
  only). Serving one brings the city's thanks once per company and tender (`t.thanked`): news "X remercie Y : …" and a
  `thanks` note (toast; for a city in need, the aid quay scene titled "X vous remercie"), and a city in need adds
  `VIRTUE_SOURCES.tenderNeed` virtue on top of the usual trust and clean-goods virtue.
- Trust and virtue per delivery shrink when one company delivers again to the same tender: full bonus the first time,
  then 40 %, 16 %… (`tenderBonusShare`, `t.served`; owner's pick 2026-12-05, splitting a delivery in 100 t sales
  farmed 10–15× the bonus). The card says it, and once you have delivered, shows your next share.
- An event can force tenders (`eventOpps`, see [10](10-world-events.md)): a shortage opens tenders for that good with
  the event's own reason, beyond `TENDER.max` but within `OPPS`.
- No "where to buy" line on the card (owner's call: the player searches; crew skills will cover it).

## Bargain lots (`LOT`, `lotsDaily`)

The reverse of a tender, at lower stakes (owner's design): a trading company of an exporting port sells off a small
lot below market. A godsend for a small ship, of little interest to a big one (owner's call). Easier than a tender (no
source to find, every importer is an outlet).
- 4 %/day chance of a new one, about one every 25 days (≤ 3 open; 8 % before 2026-12-01). Random port, not embargoed, not seasonal; good = one it exports
  (weighted by export intensity), never crude or LNG (`LOT.never`); no oil during the refinery crisis.
- Seller and story: a trading house named after the city in the flag's language (`traderNameFor`, `TRADER_STYLES` in
  `data/names.js`: « Négoce Marseille », « Santos Mercantil »…; every possible name, `ALL_TRADER_NAMES`, is known from
  loading as a proper name, so the English screen never translates it or splits it at the city link) with a reason (`lotStory`: surplus before stocktaking,
  cancelled order, debts, warehouse closing; a record harvest when an event brings it). Buying it does the seller a
  favour: `LOT.trust` trust on a company's first purchase in that lot (`takeLot`, `lot.trusted`; it was per purchase,
  and buying 100 t at a time farmed trust).
- Unit price = buy price × `clamp(1 − spread × U(0.6, 1.0), 0.80, 0.94)`, following each good's natural spread like
  tenders. Resale is at market price elsewhere (trading keeps its risk), and at no more than the lot price in the
  lot's own port (buy-back above).
- Qty = lot × U(0.15, 0.4) rounded to 500 t, clamp 1 000–8 000 t; duration 21–35 days (10–18 before 2026-12-01). Always in the news; card, opportunity sound
  and rivals' toasts only for a company with a ship that can load it there (`lotServable`, `ui/opps.js`).
- **First come, first served**: purchases reduce `left` (`takeLot`). A ship whose player ticked "Acheter le lot
  soldé à l'arrivée" on the Set sail tab (`ship.lotBuy`, `setLotBuy`) **commits** at departure (`commitLot` in
  `depart` and `launch`), announced once with its ETA; `lotRoom(lot, shipId)` = left − other ships' commitments.
  Commitments drop daily if the ship no longer heads there with empty holds. Closed lots stay visible 3 days.
- On arrival (or when released from a detention, seizure…), the ship buys `min(dwt, left)` in cash
  (`buyLotOnArrival`, `lotOnArrival` in `game.js`): note `lotBought`, or an `idle` note saying why not (sold out,
  not enough cash, market fallen below the lot price). The tick shows quantity, price and total before departure.
- AI: an idle ship with a trade budget may reposition to a lot it can reach in time (weight like two contracts),
  committing on departure; at the port its trade options price the lot through `quoteBuy`.
- Knobs: `LOT` in `trade.js`.

## Dubious lots (`DUBIOUS`, `lotsDaily`, owner's design)

In a shady port (`SHADY_PORTS`, Marseille included), the local gang sells off a small lot with no papers, well below
market (`dubiousStory`: a seized cargo, a damaged warehouse, goods diverted at sea, "fallen off a lorry").
- 1.25 %/day (about one every 80 days; 2.5 % before 2026-12-01), one open at a time, within `OPPS`; never in the news (discreet), a `dubious` note and card only for a
  company with a ship that can load it there. Price = market × `clamp(1 − spread × U(1.2, 2.0), 0.6, 0.85)`;
  qty = lot × U(0.15, 0.4), 1 000–6 000 t; 14–21 days (6–12 before 2026-12-01). Kept in `state.dubiousLots`, never in `lotAt`, `buyableStock`,
  the AI or a captain's choices.
- Bought on the ship sheet's Trade tab (`buyDubious`), in cash, empty holds, `min(dwt, left)`, two ways:
  **as is** (`cargo.dubious = 'raw'`): only sells in a shady port (`dubiousSellable`; sell button hidden elsewhere,
  outlets list shady ports only), another one than the lot's for a profit (buy-back at cost there); **rewritten papers** (`'papers'`, +`DUBIOUS.papers` 12 % on the lot price): sells
  anywhere, but outside shady ports customs may uncover the fraud at the sale, risk = `DUBIOUS.check` 0.6 × the flag's
  `customsLevel` (≈ 5 % lax to 21 % strict; 0 in a shady port).
- Rule 1: the buy card (a clear tile, every line of it kept) shows the range (lax to strict) and the penalty; the cargo card, each outlet (`douane : …`)
  and the sale confirmation show the risk here (`riskWords`, precise with a better crew). Caught (`sellDubious`):
  cargo seized, fine = half its market value (`sinistres`, `costStat('douane')`), trust −3, virtue −4, news.
- A ship under standing orders with dubious cargo calls instead of choosing where to sell (`orders.js`).
## Follow-ups: what comes after an opportunity (`sim/sequels.js`, `data/sequels.js`, owner's pick 2026-12-22)

A city tender, a bargain lot or an emergency-aid call leads somewhere, whether somebody answered or not. Knobs `SEQUEL`,
texts and stories per good `SEQUELS`, after an aid `REBUILD`; `sequelsDaily` runs right after `tradeDaily`.

- **Solved by a player**: one company delivered `HONOURS.cityShare` (25 %) of the tender, bought that share of the lot, or
  brought one aid on time. `SEQUEL.wait` (10–20 days) later the story moves on at the same port: the first entry of
  `SEQUELS[good].next` this port trades and one of the company's ships can carry (ore → the mill sells its first steel; fuel →
  the city buys vehicles…). After an aid the city rebuilds (`REBUILD`); after a lot the same seller comes back (`fidele`). Only
  that company sees it for `SEQUEL.first` (14) days (`first` + `pub`; `tenderSeen`, `lotSeen`), then everybody. A served tender
  also makes the activity grow: the port exports more of what it makes (else imports more of that good), weight ×
  `grow.k` 1.5 up to `grow.cap` 1.2, for 2 years. A chain stops after one next chapter. Solved by a rival: the story ends there.
- **Nobody came** (under 25 % delivered by everyone together, or no aid at all, even late): the call comes back once, `wait`
  days later. A tender asks for half the tonnes (`share`) at the top of the premium range; an aid gives virtue as before.
  The card says what happens next (`sequelWarn`, rule 1). It comes only if that can happen at this port (below) and a player has a
  ship that can answer. A bargain lot nobody bought has no second call.
- **Missed again, a tender**: the activity closes (`shut`). Announced `close.notice` (30) days ahead, for 2 years: the good leaves
  the port's imports, and what it made (`out`) its exports, if the port has others and at least two other ports sell it. Signed
  contracts are honoured, unsigned ones disappear on the day. A relief order (25 % of the first call, top price, following the
  world price) waits on the port's page, open to every company: delivered in full it cancels or ends the closure. If the port
  exported steel, refined products or grain, the world feels it ([10](10-world-events.md)).
- **Missed again, an aid**: pirates settle around the port for a year, then in the region ([09](09-sea-risks.md)).
- **Limits** (`canClose`, `canPirate`): 3 closures and 2 pirate ports at once; never a company's home port, never two closures for
  the same goods, never the port's last import; pirates only where the flag's registry rating is 70 or less (`pirates.rating`:
  elsewhere the navy keeps watch).
- **No extra cards**: one follow-up waits at a time (a solved story goes before a second call) and one is open at a time; each
  makes the next random tender, lot or disaster skip its turn (`owed`, `yieldTurn`). One that finds no room within `give` (45) days is dropped.
- **Same rules for rivals**: a rival's delivery counts as an answer, the closures and pirates hit everyone, and the relief
  orders are open to them (`buysHere`). No trust or virtue is ever lost for not answering.
- **On screen**: a grey « Suite · … » line on top of the card (`ui/opps.js`), a toast with « Le port » when a closure is announced,
  pirates settle or either ends (`sequel`, `piratePort`), the port's page (`ui/sequels.js`), the grey line under the port's name on the map.

## Cargo loans (`FINANCE`)

The cargo is the collateral. Lender = origin port traders (`source: 'origin'`) or destination buyers
(`source: 'dest'`, more and cheaper, against the promise to sell there).

| Profile (`financeProfile`) | when | LTV | rate | min trust |
|---|---|---|---|---|
| `etabli` | size ≥ 4 | 0.55 | 7 % | 40 |
| `standard` | other | 0.65 | 12 % | 20 |
| `louche` | shady port | 0.75 | 19 % | 0 |
| `embargo` | embargoed flag | 0.90 | 30 % | 0 |

```
ltv  = clamp((profile.ltv + dest 0.15 + track × 0.03) × clamp(0.75 + trust/200, 0.75, 1.15), 0.2, 0.95)
rate = max(3 %, profile.rate − dest 0.03 − track × 0.005)      track = loans repaid to that port (≤ 5)
limit: bank debt + everything owed on cargo ≤ creditLimit (creditRoom, sim/core.js)  → financedShare (refused under 10 %)
owed(t) = amount + amount × rate × max(1, days)/365              (simple interest, loanInterestAt)
                 + amount × 4 % × max(0, 1 − max(1, days)/20)    (short-loan fee, loanFeeAt)
```

- **One limit for the bank and the goods** (owner 2026-12-24: « If your shareholders limit your financing, why are you still able
  to get credits to buy goods instead of the rest? »): cargo loans and bank debt share the credit limit of
  [12](12-finance-bank.md). Before, cargo loans had their own, on top: half the assets, at least 3 M$.
- **Short-loan fee** (`LOAN_FEE` in `sim/core.js`, « frais de prêt court »; owner 2026-12-24: « what if the loan companies had a % fee for each
  loan bigger for shorter loans? », after « if someone is getting richer too fast, then probably in real life a service would come to
  take its cut »): 4 % of the loan if repaid at once, a little less every day (one point per 5 days), nothing after 20 days.
  A first version (60 days of interest as a minimum) was dropped: « Isn't 60 days a bit extreme? the small ships will always pay ».
  The share is written on the loan (`loan.fee`), so a loan signed before the rule has none. Selling back at the loading port costs no
  fee (undoing a purchase). Booked with the interest (`interets`, « Intérêts et frais de prêt »).
- The buy window gives interest and fee for the trip on each loan, the result once the chosen loan is paid, and the credit used
  against the shared limit; the sale card gives both to date.

- Term 60 days. Unsold at term → becomes bank debt + 5 % fee (`loansDaily`, warned 7 days before).
- Ship lost (sunk, seized, abandoned) → the loan becomes bank debt (`removeShip`).
- Borrowing from an embargoed port's lenders taints the ship.
- Cargo loans subtract from net worth and from net cash (takeovers).
- AI weighs financed plans with `AI_CAPITAL_COST` (40 %/yr opportunity cost on locked cash).

## Intel estimates (`sim/intel.js`)

One estimator shared by the Vieux briscards advice and the Set sail list (elite crew; the opportunity cards show no
source or outlet, owner's call, except the Vieux briscards' « Préparer » button below),
so the numbers agree. Costs as a voyage estimate (fuel, port and canal fees, fixed costs over sea and handling time),
distances from the tables (`legEstimate`). A ship is free where it is, or at its arrival port (`freeAt`).
- `contractOffers(state, ctx, ship)`: every contract it can reach and take (`checkContract` at the loading port),
  empty run there included, not expired on arrival, not late; sorted by profit per day.
- `bestSources(state, ctx, cid, good, port, n, { ship })` → `{ port, ship, unit, sell, toSource, days, qty,
  marginPerT, profit, perDay }`, closest first: where to buy a good to deliver to `port` (its tender price if any).
  Without `ship`, the company's closest empty ship for each source.
- **« Préparer ‹navire› »** (owner's pick 2026-12-07: not for everyone, a Vieux briscards rank-2 perk, `PREP_RANK` in
  `ui/intel.js`): an open city tender card (`ui/opps.js` `tenderPrep`) offers it for the player's docked ship with empty
  holds, not dark, not under standing orders, Vieux briscards ≥ 2, that reaches a source then the buyer soonest
  (`bestSources(…, 1, { ship })`, at most 6 ships tried). The hover detail names the ship, the source, its price, the
  quantity (`src.qty`: hold, stock and the tender's free room) and the delivery date. A click marks the good for that
  ship (`prepFocus`: `app.form.tradeFocus[ship.id] = { good, port, to }` and the slider memory `app.form.tradeQty`,
  session only, not saved) and opens Négoce if the ship is at the source, else Set sail with the source picked. At the
  source, the trade tab puts that good first, highlighted, its tender line on the prepared tender, the slider on that
  quantity; the mark is dropped once a cargo is on board. The advice card's tender rows use the same `prepFocus`.
  Without such a crew the hover detail says what the skill would give. Navigation only: no price, risk or rule changes.
- `bestOutlets(state, ctx, ship, good, qty, n)` → `{ port, unit, days, net, perDay, tender }`.
- `tenderLeads`, `bestOpportunity` (contract, tender, trade from here; by profit per day).
Purchase prices (`buyUnit`) price an open bargain lot like `quoteBuy` does (its part at the lot price, if still
open on arrival), and source stocks count it (`buyableStock`).
Every rank reads today's prices, like the trade screens, and the room left in a tender or lot after other ships'
commitments (`tenderRoom`, `lotRoom`; those commitments are public on the opportunity cards). Rank 3 adds the trend
arrow on a trade deal (`trendTag`); until v0.024 it read arrival prices and named the rivals on their way instead.

## Home-port warehouse (`DEPOT`, owner's pick 2026-12-08)

A player can build one warehouse, at the home port only, to stock goods while waiting for a better price (player
feedback). Rules in `sim/depot.js`, knobs `DEPOT` in `data/depot.js`, UI `ui/depot.js`; saved as `company.depot =
{port, size, paid, built, insured, lots[]}` (`null` without one; lot = `{good, qty, cost, from, grade, hold}`, lots of
the same good, origin, grade and hold merge). The computer never builds one (its game and random stream are unchanged).
- **Build** 1 M$ for 40 000 t; enlarge once to 120 000 t for 2 M$ more; sold (empty) for half of what was paid
  (`resale`, also its weight in the net worth, [12](12-finance-bank.md)).
- **Costs every month, full or empty** (`depotMonthly`, 1st of the month, book `entrepot`): fixed 15 k$ (35 k$ once
  enlarged) + 1 % of the stock's value at the port's sell price + optional insurance 0.5 % of that value.
- **Risks** (monthly, shown before building and on the section as rising bars with "about once every N years", the
  cost today and whether insurance covers it, rule 1): theft 1/36 (×2 in a shady or embargoed home port), 5–15 % of
  every lot; damaged goods 1/48 per month (fragile goods ×2: grain, coffee and cacao, wood; causes water, fire, or
  pests for fragile goods only), 5–20 % of one lot; building damaged (storm or fire) 1/96, repair bill 10 % of what
  was paid. Insurance pays theft and damaged goods back at market value minus a 10 % excess (book `sinistres`), never
  the building. Notes for the scenes: `entrepot-construit` (returned by `buildDepot`, played by the UI),
  `entrepot-vol`, `entrepot-avarie` (`cause` eau / feu / nuisibles), `entrepot-degats` (`cause` tempete / feu), each with
  `company, port, good, tonnes, amount`; a small film with an « Entrepôt » button (`depotNote` in `ui/notes-ships.js`; the same button on a toast when the film is off),
  scene `warehouse` in `ui/scenes.js` (`depotFilm` in `ui/notes-ships.js` picks the variant): `built` (the door rolls up, a forklift
  brings the first pallet, the company flag goes up), `theft` (night, a rusty work van with its lights off, hooded thieves,
  the guard asleep in his booth), `water` / `fire` / `pests` for damaged goods (roof leak and spreading puddle; a pallet on
  fire put out with an extinguisher; rats and a gnawed sack), `storm` / `blaze` for the building (roof panels torn off;
  the roof on fire, firemen on the quay). ☰ → Scènes « Votre entrepôt » (`KEYS.depotScenes`, `depotScenesOn`). The
  bank's stock sale (`depotBank`) has no film.
- **Use**: buy straight into it at the home market (`buyIntoDepot`: exported goods, market stock only, family discount
  and grade-A kept, cash only); unload a ship's trade cargo into it (`storeCargo`: not financed, not dubious, not dark,
  damaged part thrown away, partial if it does not fit); load an empty ship from a lot (`loadFromDepot`, embargo stamp
  as a purchase there); sell a lot at the home market (`sellFromDepot`). Handling is paid each way (book `entrepot`).
  Perishables (fruit, vaccines) are refused.
- **Guards**: a lot bought at the home port and sold there (from the warehouse, or reloaded on a ship: `cargo.boughtAt`
  keeps its origin) only gets its cost back, as for any cargo; stock never serves a tender of its own port (a ship
  loaded from it carries `cargo.depot`, and `quoteSale` skips the tender there, with no voyage result or honours);
  warehouse sales count for no honours.
- **Endings**: a forced move (embargo takeover fine) or being bought closes it (`closeDepot`: stock sold at
  market, building sold, [14](14-rivalry-takeovers.md)); in a bank seizure the stock is sold before any ship
  (`liquidateDepot`, note `depotBank`, time stops, [12](12-finance-bank.md)).
- UI: section « Votre entrepôt » on the home port's page (without one: what it holds and costs a month, and the Build button; then space, month's costs, insurance chip, risks, stock with
  « Vendre · montant » and, under each good, one paying key per empty ship docked there that can take it, « Charger 12 500 t sur Lady Grace ·
  38 k$ » (`loadKey`; the sum is the handling; ships under standing orders are left out; no such ship: one line says to bring one), quick
  purchase chips, enlarge, sell).
  On the ship, tab **Entrepôt** (`depotTabDef`, owner's ask 2026-12-31: loading was hard to find), only while she is docked where the
  warehouse is and waits for orders, greyed while a contract or dark cargo fills the holds: « Mettre en entrepôt » for her trade cargo,
  « Charger depuis l'entrepôt » when her holds are empty, and « Voir l'entrepôt » to the port page. The same card stays on her Négoce tab;
  a cargo out of the warehouse is tagged « sortie de l'entrepôt » there.

## Price guarantee (legacy)

No longer sold: `guaranteePrice` (premium `clamp(0.6 × vol × √days, 1 %, 5 %)`, floor at a port until days × 1.5 + 5)
had no button and was removed in v0.009. A floor stored by an old save (`cargo.floor`) is still honoured by `quoteSale`.

## Design notes (CLAUDE.md)

Plain arbitrage barely pays at a realistic budget outside embargoed countries; trade lives on
tenders and loans; no guaranteed price. Short trades on credit, repeated, paid far too well (two playtesters made 113 and
142 M$ in eighteen months, 2026-12-24): the owner picked three brakes together, « Limit + lenders' fee + price memory » (cargo
loans within the credit limit, `LOAN_FEE`, `TRADE_MARK`). Not to be proposed again: a cut on short hops, a 60-day minimum fee. AI estimates must use arrival prices (`quoteTradeAt`, or the best outlet is a
port whose price is momentarily high); the player's screens show today's price and only Vieux briscards rank 3 feels
the trend (owner's pick 2026-12-02).

**Follow-ups** (owner's words, 2026-12-22): « need to do follow up opportunities if the opportunity is resolved or not »; then, on
a first proposal made of cards only: « This is a good thing, but this could be cool if it had more repercussions on the map,
triggering wider events. No aid could lead piracy to developp around the port not aided. Some ports could actually stop some
activities long term due to no answer. » Pick « B » the same day: the port first, then the world (region's pirates, world events).
Agreed with it: called twice before anything happens, closure announced 30 days ahead, a way back on the port's page, never a
home port, same rules for rivals, no trust or virtue lost. Not balance-tested. On eight computer-only games of 12 years, 48 %
of tenders had nothing delivered and 88 % of aid calls no ship, so a year may bring about 5 second calls, 1 to 2 pirate ports and
about 1 closure (estimate on paper, not a run).
