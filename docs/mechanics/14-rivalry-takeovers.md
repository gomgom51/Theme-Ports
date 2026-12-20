# 14 · Rivalry: campaigns, shady tools, takeovers

Files: `sim/plots.js` (campaigns, invitations, intel, poaching, AI), `sim/takeover.js` (takeovers, bids, AI),
UI: `ui/rivals.js` (domination medal 🚩 under the side rail → Rivals tab, and the same tab in the Office, Bureau →
Concurrents, owner's pick 2026-12-10: buyout and campaign box on each rival card,
parry window), `ui/plots.js` (important notifications, invitation window, informant, shipper poaching). Every campaign
is announced to the victim as a rumour with what threatens it, until when, the expected loss and the parry price
(rule 1).

## Campaigns (`CAMPAIGN`, `FRONTS`, `orderCampaign`)

Owner's pick 2026-12-07 (option B of the tricks rework, "those tricks are inefficient and unclear for everyone"),
plus his joint level. One campaign per attacker and rival, launched from the rival card. It replaced the nine old
tricks (paid pirates, bought officials and bogus holds with a lawyer, sabotage, delayed payments, bank pressure, price
war, smear, crew poaching): each hit one port, zone, ship or shipper, the AI dodged them, prices were flat whoever the
target, and nobody saw a result.

The player picks **where** (front) and **how far** (step):

| Front | Card text | Hits |
|---|---|---|
| `ships` 🕴 Ses navires (dark tile, la Mafia; infamy hits harder) | holds, pirates, sabotage, wherever its ships go | a random ship of the target: bought officials if docked in a port with corruption > `CORRUPT_MIN` (0.15), paid pirates if at sea bound for a piracy zone, else sabotage; booked `sinistres` on that ship |
| `clients` 📉 Ses clients | lower freight wherever its ships load | a random ship: "price war in P, its shippers pay X less", booked `fret` |
| `image` 📰 Son image | trust and virtue down, takeover price too | `changeReputation` −points (both scores) |

| Step | Price (each payer) | Virtue (certain) | Leak | Hits | Scandal virtue |
|---|---|---|---|---|---|
| 1 Avertissement | 0.5 % of the target's net worth | −2 | 15 % | 2 | −8 |
| 2 Offensive | 1 % | −4 | 25 % | 3 | −10 |
| 3 Guerre ouverte | 2 % | −6 | 35 % | 4 | −12 |
| 4 Campagne commune | 2 % each, two payers | −6 each | 35 % | 6 | −12 each |

- **Against the blacklist** (owner's pick 2026-12-09, « fair indeed »): a campaign on a blacklisted company is clean: no
  virtue lost, no leak, and it is not a hostile move (`clean` in `campaignForecast`, `onHostile(…, clean)`); the forecast
  line says so. A virtuous AI campaigns only there, on the ships front, against the blacklisted rival closest to a victory
  once it is half way (`aiPlots`), and may join a joint campaign against it (`partnerAnswer`).
- Price = `max(10 k, round10k(share × max(worthFloor 5 M$, netWorth)))` (`campaignPrice`), so it follows the target's
  size. Lasts `days` 60; hits at random days 2–59, each a share of the total ± 25 %.
- Money fronts: total loss `impact` = price × U(1.4, 2.6), about twice what was paid; joint: 2.5 × a single open war
  (`jointBoost`, owner's number).
- **Mafia ties** (owner's pick 2026-12-07, "players that have bonds with mafia ... hit harder"; since 0.037 from the
  gangs' stars, owner's pick 2026-12-10): on the ships front only, the loss is × (1 + `MAFIA.ties` 5 % × every star above
  ★1, all gangs together), capped at `MAFIA.tiesMax` 80 % (`mafiaTies` in `sim/mafia.js`, read by `plots.js`; the
  old `CAMPAIGN.mafia` per infamy point is gone). In a joint campaign each payer brings its own ties for its half (the average).
  Price, parry and leak odds are unchanged. Shown on the ships tile (« Vos liens : +N % », or « Plus fort avec des
  étoiles chez les gangs »; the rule in its tooltip) and as a line under the forecast; the victim's rumour range includes it
  (`p.mafia`, kept on the campaign). The payers' hit notes carry `hit.mafia`. Image front: `image` [0, 4, 8, 12, 30] points over the campaign, halved against a holder of « Grand pavois » (`pressK`, fixed at launch; [15](15-victories-honours.md)). The forecast
  (`campaignForecast`) shows the range before paying; every hit is a booked amount on a real ship, so it cannot be
  dodged and the promise is exact.
- Each hit is reported to both sides (`campaignHit` notes: the victim without the attacker's name) and logged on the
  ship; the end report says done, parried or leaked with the toll.
- **Hit scenes** (owner's ask 2026-12-07: "people that pay to see another player fall need to see it", original and
  "specially prepared"; owner picked "build all three"): each payer's `campaign` note for a landed hit carries `hit`
  (`kind`, `shipId`, `target`…), and `handleNotes` plays scene `campaign` with `variant = hit.kind` (`campaignSceneOpts`
  in `main.js`, titles `CAMPAIGN_TITLES`), always on the target's real ship in its colours and under its flag
  (`companyFlag`), so it never reads as your own. On the ships front (la Mafia's) your agent (trench coat, soft
  hat, dark glasses, `agent` in `ui/scenes.js`) is the same man in every deal; the price war has a bare-headed salesman
  (`salesman`) instead, since that front isn't la Mafia's. `sabotage`: night quay, a Mafia frogman, a ×3 close-up of the charge,
  blast, smoke, a black rose on the water. `sabotageSea`: close-up of sand poured into the fuel filler, then the ship
  coughs black smoke, loses its wake and drifts with a distress light, seen over your agent's shoulder. `pirates`: at dusk your agent hands an envelope
  to a pirate chief in a grey speedboat, then, seen over your agent's shoulder, two speedboats grapple the ship and a red flare
  goes up (the agent's silhouette in the foreground keeps both films at sea from reading as your own hijack or breakdown; binoculars are the frame of « Un concurrent agrandit sa flotte »). `officials`: an
  envelope slid across a port clerk's steel desk in a tiled office (not the banker's wood), then a barrier drops in front of the ship, trucks
  honk and its captain argues. `price`: ×2 close-up of its booth in front of its hull, your salesman whispers to the
  queue and the coins drop off its price board. `press`: its advert covered overnight by a caricature poster (rusty
  ship, rats, cracked star), passers-by stop at dawn. Payers only; the victim keeps its warn toast and parry. ☰ →
  Scènes "Coups de vos campagnes : scène / notification" (`KEYS.campaignScenes`, `campaignScenesOn`).
- **Parry** (`counterPlot`): the victim pays `counter`, the rest stops; what hit stays lost. `counter` = what the
  attackers paid in total, 25 % more against the holder of the misdeed « Le fossoyeur » (`parryK`, averaged over the
  payers, fixed at launch, [15](15-victories-honours.md)); the forecast, the rumour and the parry window all print `counter`. Offered on the rumour toast (« Parer · X »), in the important notifications and in the parry window.
- **Leak**: one roll at launch (`campaignForecast().expose` = the step's `expose` × `leakK`: half for the holder of
  the misdeed « Le marionnettiste », averaged over the payers, [15](15-victories-honours.md)); if it leaks, on a random day the scandal hits every payer (virtue `scandal`, fine
  `fine` 50 % of its price, both names in the news), the victim learns who, and the campaign stops.
- Each payer counts it toward « Le marionnettiste » and records its price on the victim (`onHostile`, `hon.attacks`,
  kept a year), and each hit's amount toward « Le fossoyeur » (`onDealt`, split between the payers of a joint campaign).
  If the victim goes bankrupt, the ruin (domination step 1) goes to the rival that spent
  the most against it within the year, and only if that reaches `HONOURS.ruin` (10 %) of its highest net worth that
  year (`ruinedBy`).
- A takeover stops the bought company's campaigns and those against it, without a report.

### Joint campaign (step 4)

The attacker picks a partner on the card; the partner's answer (`partnerAnswer`) shows before paying. A computer
partner says yes unless it is virtuous, has less than `partnerCash` 3 × the price in cash, already runs a campaign
against the target, or the target is not ahead of it (richer, or ≥ 60 % of a victory). Another human player cannot be
invited yet. Owner's pick « everyone can team up »: a computer rival at step 3 against the company closest to a victory
(≥ `aiJoint` 75 %, and the top one among its rivals) first offers it to a partner: a willing AI joins at once; a human
gets an invitation (`state.campaignInvites`, note `campaignInvite`, window with Join / Decline / Later, answer within
`inviteDays` 10). Declined or expired → the AI goes alone in open war.

Look (owner's design keeper flags): one "selected" look for front tiles, step chips and partner chips (navy outline
+ ✓); the ships tile stays plum (la Mafia, `--shady`) whether selected or not; the expected loss and the running bar
are navy, never red, on the attacker's side (the rival's loss is your gain); the running strip has a navy left edge.

## Other shady tools

- **Poach a shipper** (`poachClient`): `(150 k + 60 k × loyalty) × rel/70`; the rival's loyalty → 0,
  its reservations cancelled, yours +2; 15 % leak (virtue −6).
- **Informant** (`buyIntel`, ship in that port): `60 k + 60 k × (1 − corruption)`; reveals campaigns
  against you (with who) and rival ships carrying parcels. Icon 🐀, the dock rat (owner's pick 2026-11-30, "a rat" =
  a snitch; replaced the 👂 ear), on the docked ship's « Un informateur dans ce port » link and the port page
  heading (`ui/plots.js`).
- **Tip-off** (`tipOff`, with a confirm): rival parcel ship searched at ≥ 80 % for 60 days; informant reward 15 % of
  the fine. The victim hears a rumour and may jettison.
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
4 deeds needs a buyer worth 3.3 times its assets, 3.75 times from 5 honours, and costs that much more.

```
size   : netWorth(buyer) ≥ 2.5 × max(1 M$, netWorth(target))                    (size, sizeRatio)
offer  : k from +20 % to +100 % above net worth, steps of 10 % (offerMin, offerMax, offerStep; OFFERS, offerOf)
price  : max(1 M$, netWorth(target)) × (1 + k) × (1 − hub discount), never below net worth   (takeoverPrice)
         paid in cash only if the shareholders accept
fee    : 3 % × max(1 M$, netWorth(target)) per try, paid at once, lost either way (fee, takeoverFee; books 'rachats')
odds   : clamp(0.8 k − shield(rep(target)) − shield(infamy(target)) + 0.2 (rep(buyer)/100 − 0.5) − 0.005 infamy(buyer), 0, 0.9)
         (odds, takeoverOdds; rep = the lower of trust and virtue; infamy = the PUBLIC part, the secret file counts
         only once revealed; shield = repShield: 0.3 point per point up to 85, 2.3 per point above; the target's infamy
         on the same scale since 2026-12-20, owner: « Like trust », −1 point per point before). Examples: target ★80,
         buyer ★90: +50 % → 24 %, +100 % → 64 %; target infamy 50 and ★40: +50 % → 21 %, +100 % → 61 %; a blacklisted
         target (infamy 80, ★20): +100 % → 58 %
wait   : after a refusal, no new offer from that buyer to those shareholders for 90 days (waitDays; company.bidWait)
gauge  : (sizeRatio − 1) / (2.5 − 1), 0…1 (sizeGauge): the ten tiles of the Rivals tab
```

Conditions (`canTakeover`, in this order): the buyer not on the blacklist (`outOfTakeovers`); a computer buyer must be a
conqueror (`mayBuy`); buyer at office level 3 (`minLevel` 2, « Le siège de la compagnie », 35 M$; level 5 until
2026-12-20); size reached; a buyout attempt left from the shareholders (`buysLeft(buyer)`, `pact.buys`, below; it
replaced « one successful buyout a year », `lastBuyout` is still written but no longer read); no reprieve running; no
other pending bid or claim on the target, and none of the buyer's own elsewhere (one deal at a time); no refusal from those shareholders in the last 90 days (`bidWait`, `bidWaitOf`);
odds above 0 at least at +100 % (`never`: no try lost in advance); **net cash** ≥ price + fee (+ embargo fine for a hub
buying an embargoed company, see [03](03-home-ports.md)). `canTakeover` takes `{ offer }` (default +20 %) and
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
  uses one attempt (`pact.buys`). Attempts come from a « rachats » promise kept at the end-of-June meeting (1 / 2 / 3 by
  tier, one less if short, none if broken), valid until the next meeting. A company without a pact has no limit
  (`buysLeft` = Infinity). A blocked try says why (`noBuysWhy`).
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
  important notifications (🤝, urgent while it does not hold) show the vote date and odds. The human target can accept
  now (« Vendre maintenant »: sale without vote), or ask for six months (`askReprieve`, once per bid, odds
  `clamp(0.3 + trust × 0.006 − 0.25 × previous reprieves, 0.05, 0.95)`). The first bid of a game plays the office
  scene (`hostile`: the rival's share certificate lands on the desk; ☰ → Scènes → Offre de rachat; `hostileSeen`).
- **The verdict film** (owner's pick 2026-12-17, "these are 2 good ones and should play alternately"; `ui/votescene.js`,
  scene `vote`, 200 × 112 chunky): for a human buyer or target, two films taken in turn (`nextVoteStyle`, the first one
  random). « À main levée »: the offer letter opens in the target's boardroom (portraits of the founders, brass lamps,
  the target's banner), hands rise for and arms fold against, the gavel falls; accepted, the target's banner rolls up and
  the buyer's unrolls; refused, the letter is torn. « Boules blanches, boules noires »: shareholders arrive at the
  target's tower at dusk, drop white or black balls in a brass urn, the tray is counted; accepted, the roof flag changes
  and fireworks rise in the buyer's colour; refused, the lights go out in the rain. The count follows the odds and the
  majority the verdict (`voteBallots`); colours and emblems are the two companies' own (`voteSceneOpts` in `main.js`).
  ☰ → Scènes → « Vote des actionnaires » (scène / notification, `pda-vote-scenes`). The credits play the balls film.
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
- **Keep or sell the bought ships** (owner's pick 2026-12-08, with the head-office costs of
  [12](12-finance-bank.md): a bought fleet goes past twelve ships at once, and rule 2 says no selling chore). The
  buyout window lists the target's ships, all ticked (`buyoutShips` in `ui/rivals.js`, « Tout garder » / « Tout
  vendre »); an unticked ship is taken by the broker the day the buyout goes through, voyage in progress included
  (`buyoutSale`: the usual `salePrice`, 95 % of its value, plus its trade cargo at cost; a cargo loan stays due, a
  contract in progress leaves with the ship without penalty). Ships that cannot be sold stay with the buyer
  (`buyoutLock`: dark job or discreet parcel on board, held by pirates, seized). The window shows the fleet after the
  buyout, its head-office costs next to today's, and the proceeds, live (`buyoutFleet`). The choice travels with the
  move: `makeBid(…, { sell, ctx })` keeps it on the bid for a human target (`bid.sell`) and `executeTakeover` sells
  after the transfer (only if the shareholders accept); the buyer's note says how many were kept and sold. A computer buyer keeps everything and prunes
  by its own fleet rule ([16](16-ai.md)): measured, a buyer goes from 13 ships to 22 and back to 15 within two months.

Rivals tab (`ui/rivals.js`): two short lines of rule at the top, « Racheter : … » and « Briser : … » (`.rival-rules`, the
full rules on hover, `takeoverRuleTip` and `breakRuleTip`); per rival, "Votre
taille : ×1,9 la sienne · il faut ×2,5", ten tiles filled with your badge (`sizeTiles`, CSS `.stake*`), the offer range
(+20 % to +100 %: price and the shareholders' odds at both ends), the fee per try, and « Faire une offre »; under it the
claim box (`breakBox`, below; its debt in bold navy when over the limit: the target's loss is your gain, never red).
Under the rules, one line: « Tentatives de rachat : N, jusqu'à la réunion de fin juin » (or none, and how to earn them;
the use rule on hover). A blacklisted rival adds one line on what dismantling it would give today
(`dismantleLine`). The buyout window (`takeoverDialog`) opens on +50 % (or the most your
net cash pays): a slider from +20 % up to what you can pay, the price, the odds in large type with their parts in points
(`oddsParts`: your offer, its reputation, its infamy, your reputation, your infamy), the fee and what is paid on
success; the button « Faire l'offre · fee » is off at 0 %, and the window says when the shareholders vote and that the offer must
still hold that day. A toast gives the vote date and odds; the verdict comes on that day (film, or toast with the next
possible offer after a refusal). The
victim's window (`bidDialog`) and the pink banner show the offer, the vote date and its odds. Reputation card
(`ui/reputation.js`): « Rachat : −N points » = the chance your reputation takes from a buyer.

AI (`aiTakeover`, same rule): once a month, a conqueror that can try picks its offer with `aiOffer`: the lowest offer
giving 50 % (`aiOdds`), else the highest it can pay with its 10 % margin if that gives at least 30 % (`aiOddsMin`), else
no try; it aims at the biggest such target. The domination expert (`web/js/sim/brains/domination.js`) uses `aiOffer`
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
wants to buy gives up the extra ships of its promise (owner: « A player that will take buying attempts will sacrifice
his growth »).

## Breaking a rival: the claim (`BREAK`, `canBreak`, `fileBreak`, `breakDaily`)

Owner's pick 2026-12-19/20 (« I want to revert to trying to build a player that will try to bankrupt or buy other
players »; option B « buy or break »; « Why taking everything without drawbacks? I want to remind you that sole master
was broken too before »; « 30 days for everyone »). The second door of "Sole master on board". Not balance-measured.

```
open    : the target's debt > its credit limit (overLimit; creditLimit in core.js: bank share of its fleet
          under its pact + trust, [12](12-finance-bank.md))
who     : only the company that spent the most against it over the last 12 months (spentAgainst, breakerOf:
          hon.attacks from honours.js onHostile = campaigns, poached crews and shippers, tip-offs), at office level 3
          (TAKEOVER.minLevel), with a buyout attempt left (buysLeft), may buy (mayBuy: not blacklisted; among
          computers, conquerors only), no other deal pending (bid or claim, either side)
price   : the lowest offer, net worth + 20 % (takeoverPrice at offerMin), paid from net cash on the due day, plus
          the embargo fine for a hub ([03](03-home-ports.md)); no vote, no fee
grace   : graceDays 30 days, for every target (owner: « 30 days for everyone »)
cost    : virtue −10 (BREAK.virtue, 'créance'), plus every cost of a buyout (head-office costs, pact limit,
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
- **Warnings** (rule 1, `ui/alerts.js` and the Rivals tab): a human whose debt passes `watch` 85 % of its limit while a
  rival that could act has spent against it gets a watch line naming that rival; over the limit, an urgent line; a
  claim on it, an urgent line with the date; its own claim, an info line (urgent if it no longer holds). Each rival card
  shows its debt against its limit and who spent the most against it (`breakBox`), and the 🚩 page lists every rival as
  bought, broken, « à briser », « rachetable » or « à l'abri » with why ([15](15-victories-honours.md)).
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
(`sim/leadersay.js`): at the first hit of the player's campaign on it (once per campaign, never per hit; it does not know
who), when it parries the player's campaign, when its own campaign against the player makes a scandal, when a customs tip
from the player catches its cargo, when either side makes a buyout offer on the other, and when either side files a
claim on the other (`claim`, `claimOn`, data/leaderlines.js; `claim` is loud, like `bid`).

## AI campaigns (`aiPlots`, monthly day 15)

Parries any campaign against it it can afford × the style's `parry` (8 for most; Old firm 3 and 95 % of the time,
Pioneer 6, Gambler 15; otherwise 60 %; difficulty misses `AI_MISS` once per campaign). Vertueux never attacks. Needs
cash ≥ 2.5 M$. Target: conqueror → cheapest prey at or below its level; others → the rival closest to a victory
(≥ 60 %), else the richest if ≥ 80 % of its own worth. 4 % poach, 6 % campaign (conqueror 18 %), both times the
style's `attack` (Shark ×2.5, Gambler ×1.3, Pioneer ×0.8, Old firm ×0.5; at most `AI_ATTACK_MAX` 33 % a month). Front:
image if the target has no ship; ships if the AI has any infamy (secret file included: its Mafia ties hit harder there);
else image a third of the time against trust ≥ 60, otherwise ships or customers. Step: the highest
whose price is under a quarter of its cash. Joint offers: see above.
The rival card (Victoire → Concurrents, or Bureau → Concurrents) shows each computer rival's style, so a Shark's campaigns are no surprise.

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Takeovers, the size rule (owner's pick 2026-12-01, kept as built 2026-12-04 after two measured builds; the share
  slices before it were judged "too complicated and too central, you have to care about who buys who"; mechanics
  doc 14): one move, once the buyer's net worth (assets + image of the honours held, owner's pick 2026-12-09) is 2.5 times
  the target's; from office level 3 (level 5 until 2026-12-20), with a buyout attempt earned at the shareholders' meeting
  (one successful buyout a year until 2026-12-20). Shareholders' vote (owner's design 2026-12-17, « we
  need to nerf the buying of competitors », « why would shareholders sell you if you just offer the value they hold? »,
  « high infamy is like almost impossible to buy out »): the buyer offers +20 to +100 % above net worth (paid from net
  cash = cash − debt − cargo loans, never borrowed, only on success), every try costs 3 % of the target's net worth
  (lost either way), the odds are shown before the try (+8 points per 10 % of offer, −0.3 per point of the target's
  reputation up to 85 and −2.3 per point above, its public infamy on the same scale (−1 per point until 2026-12-20), buyer's reputation −10 to +10, −0.5 per point of its public infamy,
  0 to 90 %), and after a refusal no new offer to those shareholders for 3 months; AIs use the same rule. The shareholders
  meet and vote a week after the offer (owner's pick 2026-12-17, « so the player has to wait a bit »: one waiting offer per
  buyer, it must still hold that day or it falls with its fee, a film for the human side, `ui/votescene.js`). A human
  target gets a 30-day offer with the odds frozen, can ask for six months (odds from trust) or sell at once, and is
  warned when a rival reaches 80 % of the size, then when it can buy (with its best odds). The blacklist (2026-12-09 to 2026-12-19) took a company out of the
  takeover game both ways; since 2026-12-20 it buys nobody but can be bought or broken, and is dismantled (below). A
  bankruptcy counts for sole master too (its ruin is credited to the rival that spent the most attacking it within the year, at least `HONOURS.ruin` of
  its highest net worth that year). The gravedigger misdeed no longer counts ruins (owner's pick 2026-12-08, they almost
  never happened): it goes to the most money made to lose by campaigns, at least `HONOURS.dealt` (50 M$). Among AIs only conquerors buy.
  Lessons: a price to save in cash while the target grows is never reached (0 of 16); a rule where every company
  buys removes the other paths' only contenders; a pariah priced like the others is the cheapest buy.
- The claim and the dismantle (owner's picks 2026-12-19/20, « buy or break »; his words in
  [15](15-victories-honours.md), owner's notes): a rival in debt beyond its credit limit can be broken by the company
  that spent the most against it in 12 months, at level 3, with an attempt from its shareholders; 30 days for everyone
  to recover; the lowest offer paid in cash, debts taken on, no vote or fee, −10 virtue, every other cost of a buyout. A
  blacklisted company bought or broken is dismantled: ships sold to the buyer, embargo-stamped ones turn pirate and hunt
  the buyer 120 days (+10 % attack odds per ship, up to ×2). Not measured.
- Campaigns against a rival (owner's pick 2026-12-07, mechanics doc 14: one campaign per rival, fronts ships / customers /
  image, steps 0.5 / 1 / 2 % of the target's net worth, the target loses about twice what was paid over 60 days, joint
  campaign at 2.5 × an open war, « everyone can team up »): every hit is a booked amount on a real ship (never dodged, the
  forecast is exact), always costs virtue, may leak (scandal), the victim hears a rumour with the expected loss and the parry
  price (what the attackers paid, 25 % more against the holder of « Le fossoyeur »), and both sides get every hit and the end report. AIs parry when cheap and aim at the rival
  closest to a victory (conquerors at their cheapest prey); at 75 % they offer a joint campaign (a human gets an invitation).
  Mafia ties (owner's pick 2026-12-07, from the gangs' stars since 2026-12-10): on the ships front, +5 % loss per star
  above ★1, all gangs together, up to +80 %; price, parry and leak unchanged.
