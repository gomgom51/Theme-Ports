# 14 · Rivalry: shady deals, attacks, takeovers

Files: `sim/plots.js` (plots, attacks, intel, AI), `sim/takeover.js` (takeovers, bids, AI),
UI: `ui/plots.js` (shady deals, sold by « La Mafia », EN "the underworld": shady middlemen at the bottom of a
shady port's sheet), `ui/rivals.js` (domination medal 🚩 under the side rail → Rivals tab). Every move against a rival is announced to the
victim as a rumour with what threatens it, until when, and how to parry (rule 1).

Look (owner's call): everything sold by « La Mafia » uses one dark theme, the plum, cream and gold of the ship sheet's
"La Mafia opère à…" box (CSS tokens `--shady`, `--shady-ink`, `--shady-gold` in `style.css`): its section on the port
sheet (`.underworld`) and its three confirm boxes (pirates, officials, sabotage: `confirmBox(…, { dark: true })`, a red
top edge keeps the risk cue since the action buttons turn gold). The informant and parcel offers keep the paper look.

## Shady deals (`orderPlot`, ordered from a ship docked in a shady port)

| Kind | Price | Duration | Effect | Exposure risk | Scandal |
|---|---|---|---|---|---|
| pirates (zone) | 500/700/900 k by zone level | 60 d | attacks ×4 and +1.5 strength on the target's ships in that zone | 25 % | virtue −20, 1.5 M$ fine |
| corruption (port, corruption > 0.15) | `400 k + 600 k × (1 − corruption)` | 90 d | 75 % of the target's calls held 6–14 days; lawyer `40 k + 9 k/day` frees in 24 h | 20 % | virtue −15, 0.8 M$ |

One deal per target/kind/place at a time. Scandals end the deal and reveal the buyer.

Other shady tools:
- **Poach a shipper** (`poachClient`): `(150 k + 60 k × loyalty) × rel/70`; the rival's loyalty → 0,
  its reservations cancelled, yours +2; 15 % leak (virtue −6).
- **Informant** (`buyIntel`, ship in that port): `60 k + 60 k × (1 − corruption)`; reveals plots
  against you (with who) and rival ships carrying parcels. Icon 🐀, the dock rat (owner's pick 2026-11-30, "a rat" =
  a snitch; replaced the 👂 ear), on the docked ship's "Un informateur à …" link and the port page heading (`ui/plots.js`).
- **Tip-off** (`tipOff`): rival parcel ship searched at ≥ 80 % for 60 days; informant reward 15 % of
  the fine. The victim hears a rumour and may jettison.

## Rivalry attacks (`ATTACKS`, `orderAttack`)

Always cost virtue (certain), may leak (scandal), the victim gets a rumour with the parry price
(`counterPrice`, `counterPlot`).

| Kind | min level | Days | Virtue | Leak | Price | Effect | Parry |
|---|---|---|---|---|---|---|---|
| sabotage (ship docked in shady port needed) | 1 | 45 | −3 | 25 % | 250 k + 1.5 % ship value | −12…−22 condition at next call (2–6 days), min 25 | guards 1 month (0.8 % value) |
| payments (you must be the shipper's loyal partner) | 2 | 90 | −2 | 20 % | 200 k | target's payments from that shipper delayed 40–75 days | collection agency 100 k |
| bank (target level ≤ yours) | 3 | 180 | −4 | 30 % | max(300 k, 0.6 % fleet) | credit limit ×0.5 | other bank 100 k + 1 % debt |
| pricewar (port) | 2 | 60 | −2 | 15 % | 300 k + 80 k × size | target paid 20 % less there | 50 % of price |
| smear | 2 | 56 | −3 | 30 % | 250 k + 1 k × target trust | −1 trust and virtue per week | 150 k |
| crew (target crew with XP, your ship receives) | 1 | 14 | −2 | 20 % | 120 k + 60 k × points | target crew −1 point after 7 days, yours gains | 80 k × points |

("min level" is the office level shown to players, 1-based; code uses 0-based `minLevel`.)
Each move counts toward "Le marionnettiste" and records its price on the victim (`hon.attacks`, kept a year). If the
victim goes bankrupt, the ruin ("Le fossoyeur", domination step 1) goes to the rival that spent the most on moves
against it within the year, and only if that spending reaches `HONOURS.ruin` (10 %) of the victim's highest net worth
that year (`ruinedBy`; owner's call 2026-12-05: the exploit hunt sniped dying rivals with one 300 k$ smear).

## Takeovers (`TAKEOVER`): the size rule

Owner's pick 2026-12-01, after the share slices were judged too complicated and too central ("you have to care about
who buys who"). One move, one question: are you big enough? The owner kept these numbers as built on 2026-12-04,
with "Sole master on board" in three steps, after two measured builds (`docs/balance/history.md`).

```
size   : netWorth(buyer) ≥ 2.5 × max(1 M$, netWorth(target))                    (size, sizeRatio)
price  : max(1 M$, netWorth(target)) × (1 + 0.15 + 0.002 × trust(target)) × (1 − hub discount), never below net worth
         → +15 % at trust 0, +35 % at trust 100 (premiumOf): trust keeps a small influence
gauge  : (sizeRatio − 1) / (2.5 − 1), 0…1 (sizeGauge): the ten tiles of the Rivals tab
```

Conditions (`canTakeover`, in this order): neither side on the blacklist; a computer buyer must be a conqueror
(`mayBuy`); buyer at office level 5 (`minLevel` 4); size reached; no buyout by this buyer in the last 365 days
(`lastBuyout`, `nextBuyout`); no reprieve running; no other pending bid on the target, and none of the buyer's own
elsewhere; **net cash** ≥ price (+ embargo fine for a hub buying an embargoed company, see [03](03-home-ports.md)).
The target's home-port warehouse, if any, is closed first (stock sold at market, building sold, `closeDepot`): the money
follows its cash. A hub expelled to an embargoed country closes its own warehouse the same way (said on the confirmation).

- **Blacklist = out of the takeover game, both ways.** A blacklisted company cannot be bought, buys nobody, and is not
  counted for "Sole master on board" by clean companies ([15](15-victories-honours.md)). It can still be ruined. No
  dismantling, no shell-company price, no special reprieve odds: the shadow fleet no longer interacts with takeovers.
  A clean target can flee a buyer by crossing the blacklist line; if it was the buyer's last clean rival, the buyer
  wins (warned before the dark job that crosses the line, `crownedByBlacklist`).
- **A first buyout is step 1 of "Sole master on board"** ([15](15-victories-honours.md)): after it the buyer no longer
  has to buy the others, it must outweigh them together and keep that lead 24 months. Each further buyout still
  helps (one rival less to outweigh), and buying them all wins at once.
- AI target: immediate. Human target: 30-day bid (`makeBid`); executes if it still holds (size, cash). The target can
  accept, or ask for six months (`askReprieve`, once per bid, odds
  `clamp(0.3 + trust × 0.006 − 0.25 × previous reprieves, 0.05, 0.95)`). The first bid of a game plays the office
  scene (`hostile`: the rival's share certificate lands on the desk; ☰ → Scènes → Offre de rachat; `hostileSeen`).
- Humans are warned twice (`takeoverDaily`, rule 1): once per rival when a level-5 rival that may buy reaches 80 % of
  the required size (`warnAt`, ×2.0; `sizeWarned`), then when it has the size and the cash (at most once a year per
  rival, `rewarnDays`, `riskWarned`: its cash crosses the line back and forth; never for a rival whose offer is already
  on the table). The Rivals
  tab shows the same in a pink box with the rival's gauge, and the important notifications keep a line. How to escape:
  grow faster than the rival; ask for six months when the offer lands.
- Execution: buyer pays price, takes target cash and debt, ships, orders, contracts, payments,
  receivables, shipper loyalties (best of both), ports served, lender track records; trust/virtue
  blend toward the target weighted by fleet value (50 %); public infamy inherited (weighted), never the target's secret file. Plots and bids
  involving the target end. Target eliminated (buyer credited as "fossoyeur"). `lastBuyout` starts the buyer's year.
- Preview (`takeoverPreview`) shows resulting scores and infamy (warned if it would cross the
  blacklist line, the buyer's own secret file included).

Rivals tab (`ui/rivals.js`): one line of rule at the top (full rule on hover); per rival, "Votre taille : ×1,9 la
sienne · il faut ×2,5", ten tiles filled with your badge (`sizeTiles`, CSS `.stake*`), the price as "net worth + N %"
and the buy button; a blacklisted rival shows one grey line instead.

AI (`aiTakeover`, monthly day 20): conquerors only. 60 % chance (`aiChance`) times the style's `takeover` (Old firm
and Scrapper ×0.8, Gambler and Shark ×1.5, at most 90 %; styles in [16](16-ai.md)); among the targets it can buy with
a 10 % net-cash margin (`aiReserve`), it takes the largest by net worth; skips a purchase whose inherited infamy would
blacklist it; a hub buys an embargoed company only as its last clean rival. Builders, virtuous and shadow AIs never buy.

Why this shape (lessons): with a price that multiplied with trust and had to be saved in cash, the price ran away while
the buyer saved, and nobody won domination (0 of 16); with slices, each buyout removed another path's only contender
and the shadow fleet needed special rules that made the other paths bounce. A size test moves with the same net worth
as the ranking, so growing is progress; the level-5 gate and one buyout a year keep the first eight years to the other
paths.

## AI plots (`aiPlots`, monthly day 15)

Parries anything it can afford × the style's `parry` (8 for most; Old firm 3 and 95 % of the time, Pioneer 6,
Gambler 15; otherwise 60 %). Vertueux never attacks. Needs cash ≥ 2.5 M$. Target:
conqueror → cheapest prey at or below its level; others → the rival closest to a victory (≥ 60 %),
else the richest if ≥ 80 % of its own worth. 5 % shady deal (if it has a ship in/to a shady port),
4 % poach, 6 % attack (conqueror 18 %), poach and attack times the style's `attack` (Shark ×2.5, Gambler ×1.3,
Pioneer ×0.8, Old firm ×0.5; attack at most `AI_ATTACK_MAX` 33 % a month), each only if cash > 3–4× price.
The rival card (Victoire → Concurrents) shows each computer rival's style, so a Shark's attacks are no surprise.
