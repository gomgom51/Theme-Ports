# Balance lessons

What went wrong when the game was measured, and the guard that keeps it from coming back. Moved from `CLAUDE.md`
(2026-12-17) so it is read when balancing, not by every task. Add a lesson here when a measured run teaches one; the
results themselves go in [history.md](history.md).

## Trade and the AI

- Lessons (trade): AI trade estimates must use the price expected on arrival
  (`quoteTradeAt`), or the "best outlet" is a port whose price is momentarily high and
  margins melt (the player's screens show today's price with its usual swing; only a Vieux briscards crew at rank 3
  feels the trend, ▲ ■ ▼, owner's pick 2026-12-02: `quoteSellNow`, `sellTrend`, `TREND_STEP` in `sim/trade.js`); a global `SPREAD` rise mostly helps bulk (widest spreads), so spreads
  are compressed per goods, with liquid bulk kept narrow (huge volumes).
- Lesson (trade, owner's playtest 2026-12-01): cargo sold in the port where it was loaded is bought back at no more than
  it cost (no tender, no honours, no lender credit; owner's pick: a mistake stays undoable). Reselling on the spot
  paid without risk: bargain lots, dubious lots in their own shady port, the family-first discount, and tenders in a
  port that also exports the good. Any new discount at purchase must stay behind this cap. A lot's trust comes once
  per company, not per click.
- Lesson (trade, owner's playtest): plain arbitrage between exporters and importers barely pays at a realistic
  budget, outside embargoed countries. Trade lives on city tenders (fixed price, first come first served, rival
  commitments announced with their ETA) and cargo loans that let a small company fill a hold. No guaranteed
  price: trading keeps its risk. A tender's free quantity subtracts every other ship's commitment (own fleet
  included), and a ship commits as soon as its departure is planned, or several ships chase the same lot.
  A tender premium must follow each good's natural spread (`GOODS.spread`): a flat 10–26 % made dear goods
  (machines, manufactured goods) a fortune for small general cargo ships, which then won 8 of 16 strategy markets
  while bulk won none. Leverage needs a cap (cargo loans ≤ half the net worth then, within the credit limit since 2026-12-24) and the AI must charge itself the opportunity cost of
  cash locked in cargo (`AI_CAPITAL_COST`), or it trades instead of buying ships: fleets stall, a few AIs
  become near-zero zombies and the richest snowball. Compare variants on the same seeds: any change to the
  random stream reshuffles single-seed results.
- Lesson (trade on credit, 2026-12-24): a second purse beside the one the shareholders watch is where the money goes. Cargo
  loans had their own cap, paid interest by the day (1.2 M$ of interest on loans that made 51 M$ for a playtester), and a
  trade's mark on a price was gone in weeks. Three brakes were measured one by one and together (`history.md`); none is
  enough alone. A rule that bites on a trade's length must be read against real trip lengths (testers: 25 days at most, half of them
  5 or less) before its number is set. Four games cannot rank two rules; pool the rule sets that share a rule.
- Lessons (AI, balance pass after tenders and financing): every AI decision that can touch an embargoed port must
  check `avoidsEmbargo` and price `embargoCost`, including "sell here or carry the goods elsewhere" for cargo already
  on board. That branch once ignored it, and enforcing-flag AIs (US, NL, GR) detoured to Iran and Russia for a better
  price, then paid fines of up to 12 M$: it hid half the growth and caused the only bankruptcy. A possible fine larger
  than `EMBARGO_FINE_MAX` × net worth is refused. Laid-up ships must come back when freight recovers, even for a
  company with little cash (reactivation needs only its cost plus a small buffer), and a ship laid up for over a year
  is sold while the company is in debt, or small fleets die at the quay.

## Victories

- Lessons (victory tuning): non-exclusive deeds are the easiest path (nobody can take them from you), so their
  thresholds sit high; a shadow AI must ignore its flag's embargo stance, seek dark ports, avoid gang grudges and refuse
  jobs over 22 % customs risk, or it either never gets dark jobs or loses its fleet to seizures; an AI with no ship
  must be allowed to buy one despite its debt, or it idles forever.

## Shippers

- Lesson (shippers): a client's loyal-partner reservations must be extra offers on
  top of a port's contract pool, never take its slots, or idle fleets pile up.

## Home ports, profit tax, ship prices

- Lesson (home ports, starting-cities check on v0.032, 2026-12-08): the flag's profit tax compounds over a game and
  outweighs the port's perk, crew wages and loan rate together (cities under 12 % won 24 of 48 full games, the others
  18 of 138; zero-tax cities 8 of 9). Owner's pick, no test asked: every tax under 12 % moved halfway to 12 % (range
  now 6 to 21 %). Keep the spread narrow; a perk cannot make up for a wide tax gap. The population suite cannot rank
  home ports (one or two games each): use the cities runner in `docs/balance/reports/2026-12-08-v032-check/tools/`.
- Lesson (profit tax, owner's save 2026-12-10): the tax is monthly on the books, so a cargo bought one month and sold
  the next was taxed on its whole sale (4.84 M$ instead of 2.72, unannounced). Losses are now carried forward
  (`taxDue`, `company.taxLoss` in `sim/home.js`) and the coming tax is shown in Finances, Résultats and, when it beats
  the cash, the important notifications. A purchase booked in the books (`rachats`) stays out of the tax base, or a
  carried loss would erase years of tax.
- Lessons: used-ship prices must follow earning power (slow `AGING.dep`),
  otherwise cheap old hulls give runaway returns; the AI must price expected
  embargo fines (it now does, `embargoCost` in `ai.js`) or it bleeds billions. No ship may be worth more than it
  costs the moment it is bought (playtest 2026-11-28): a new build is priced on the same `shipIndex` as its value,
  keeps its yard factor, and pays its flag aid back if sold within `NEWBUILD_AID.years`; a used listing never sits
  below its value (`LISTING_MARKUP` in `game.js`).
- Lessons (balance check of v0.103, 2026-12-24): a source without a ceiling decides a victory by itself. Infamy with no
  maximum in the shareholders' vote made one company impossible to buy, and shipper reports that always counted in full
  carried respect and cancelled the shadow fleet at the same time. Any new term in a vote, and any new source of virtue or
  of order of the seas, needs a cap or a wear (`TAKEOVER.odds.infamyMax`, `DENOUNCE_WEAR`). A move that stops a countdown
  must leave the target a way to keep it running (a record to spare), or one rival with one move blocks the path for good.
  A setback that can be repeated must cost less than what is rebuilt between two of them (customs at ✮3).
- Lesson (sole master, 2026-12-24): a path no computer player wins is not proof that its rules are too hard. Sole master
  took 0 of 59 computer games the day two blind playtesters won it in nineteen months, because they traded goods forty times
  more than the experts do (`history.md`). The experts hold trade back on purpose: 60 % of the spare cash (`tradeShare`),
  40 % a year charged on locked money (`AI_CAPITAL_COST`), a risk margin that grows with the days, loans from the loading
  port only, no embargoed port for the sole master (which of these weighs most was not measured). Before easing a path,
  compare the experts' money with a played game's.
