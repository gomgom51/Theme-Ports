# 14 · Rivalry: shady deals, attacks, takeovers

Files: `sim/plots.js` (plots, attacks, intel, AI), `sim/takeover.js` (takeovers by share slices, AI),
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
Each move counts toward "Le marionnettiste" and records `lastAttack` on the victim (→ "Le fossoyeur"
if it goes bankrupt within a year).

## Takeovers by share slices (`TAKEOVER`, owner's pick 2026-12-01: "gradual stakes + loyal holders")

```
price  = max(1 M$, netWorth(target)) × (1 + trust(target)/50) × (1 − hub discount)     (takeoverPrice)
loyal  = max(min(20 %, trust/5 %), known infamy × 0.6 %), at most 90 %                 (loyalShare; secret file excluded)
slice  = price × 10 % ÷ (1 − loyal)                                                    (slicePrice, worked out again each time)
free   = floor((1 − loyal) × 10) slices                                                (freeSlices)
control at 6 slices (51 %): the target is absorbed, nothing more to pay
```

A company's shares are 10 slices (`SLICES`). A buyer buys one slice at a time (`buySlice`), at most one a month
(`everyDays`), paid from **net cash** (cash − debt − cargo loans), never borrowed. Half of each payment goes into the
target's cash (`inject`), half to the holders who sell (leaves the economy). The stake lives on the target:
`company.stake = { by, n, paid, since, last, asked }`; only one buyer per target at a time (`stakeOf`). A stake counts
in the buyer's net worth at what it cost (`stakesHeld` in `core.js`) while the target is alive. Slices can't be
resold: if the target goes bankrupt before control, they are lost (said on the slice dialog and under the rival card's
tiles, and a note when it happens). If the buyer or the target lands on the blacklist, `stakeOf` stops counting the
stake at once (so nobody stays locked out by "one buyer at a time") and `takeoverDaily` hands it back to the market,
refunding the buyer what it paid (owner's choice pending 2026-12-01, refund recommended; notes to both sides, news;
said in the dark-job warning before the blacklist line).

Conditions (`canBuySlice`, reason shown on the rival card): target not blacklisted (its shares are under sanctions:
it can only be ruined; this replaced dismantling at 2× net worth); buyer not blacklisted; buyer level ≥ target level;
no reprieve running; no other buyer holding a stake; the loyal holders leave at least 6 free slices (else control is
out of reach, so an infamous shadow company is safe as long as it behaves badly); a month since the buyer's last
slice; net cash ≥ slice price (+ the embargo fine on the control slice: hub buying an embargoed company, fine on
everything its slices cost, see [03](03-home-ports.md), shown from the first slice).

- Control (6th slice, `executeTakeover`): buyer takes target cash (so the injected halves come back) and debt, ships,
  orders, contracts, payments, receivables, shipper loyalties (best of both), ports served, lender track records;
  trust/virtue blend toward the target weighted by fleet value (50 %); public infamy inherited (weighted), never the
  target's secret file. Plots involving the target end; stakes the target held elsewhere go back to the holders.
  Target eliminated (buyer credited as "fossoyeur"); `absorbed.price` = what the slices cost. Bought out is not
  bankrupt on screen: « rachetée » in the map-corner standings and the rankings, and the end screen of a bought human
  company says who bought it (`checkEnd` in `game.js`).
- The target hears of every slice (note `stake`, news for everyone). It can **buy a slice back** at today's price,
  paid from net cash, the money going to the buyer (`canBuyBack`, `buyBack`), or **ask for six months** (`askReprieve`,
  once per slice bought against it; odds `clamp(0.3 + trust × 0.006 − 0.25 × previous reprieves, 0.05, 0.95)`): no
  slice until then, the stake stays.
- Humans are warned when a rival can afford the slices still needed for control (`couldControl`, `takeoverDaily`):
  at most once a year per rival (`riskWarnDays`, `company.riskWarned` = last warning per rival), never about the rival
  already buying their shares (the pink box says it), with how to protect themselves (higher trust: price and loyal
  holders; a higher level, only while that rival is below the top level; faster-growing net worth). The important
  notifications list every rival who can afford it, every day.
- First slice ever bought against a human company: the scene `hostile` (`ui/scenes-honours.js`, owner's pick B):
  at night in the victim's own office (`officeShot`, fine pixels, darkened), a share certificate with the buyer's
  seal (`shareCertificate` in `ui/logos.js`, no text) slams onto the desk while the buyer, smooth, walks out with a
  briefcase. Once per game (`company.hostileSeen`); ☰ → Scènes « Rachat de vos parts » (scène / notification,
  `hostileScenesOn`, key `pda-hostile-scenes`). Later slices: a toast with « Concurrents ».
- Preview (`takeoverPreview`) shows the remaining cost and the scores and infamy after control (warned if it would
  cross the blacklist line, the buyer's own secret file included).

Interface (owner's pick 2026-12-01, "B logo tiles"): Victoire → Concurrents. Each rival card has a share box: one line
in words (who holds what, free, loyal 🔒; loyal shown as the whole slices they block, so the line adds up to 100 %, the
exact share on hover), ten tiles (the buyer's slices carry its medallion and its colour as the
border, free tiles outlined, loyal tiles greyed with 🔒), an ink line after the 6th tile labelled « contrôle : 6
tranches », then the next slice's price (and the date it becomes possible) with « Acheter une tranche · prix ». When a
rival holds your shares, a pink box (`.bid-banner` look) tops the tab with the same tiles and the two answers
(« Racheter une tranche », « Demander six mois (chance) »). CSS `.stake*` in `style.css`.

AI (`aiTakeover`, monthly day 20). First it defends: buys a slice back when its net cash covers 2.5 slices
(`aiDefendCash`), else asks for six months once the buyer holds 3 slices (`aiAskFrom`). Then it carries on with a stake
it started (next slice when net cash ≥ slice × reserve). Otherwise, 30 % chance, conqueror 60 %, times the style's
`takeover` (Old firm and Scrapper ×0.8, Gambler and Shark ×1.5, at most 90 %; styles in [16](16-ai.md)), it starts on
the cheapest prey (price ÷ net worth at most 1.8, conqueror 2.9) whose remaining control cost it can pay with a
reserve (×1.3, conqueror ×1.1), skips purchases that would blacklist it, and takes an embargoed company from a hub
only for the last rival or as shadow AI.

## AI plots (`aiPlots`, monthly day 15)

Parries anything it can afford × the style's `parry` (8 for most; Old firm 3 and 95 % of the time, Pioneer 6,
Gambler 15; otherwise 60 %). Vertueux never attacks. Needs cash ≥ 2.5 M$. Target:
conqueror → cheapest prey at or below its level; others → the rival closest to a victory (≥ 60 %),
else the richest if ≥ 80 % of its own worth. 5 % shady deal (if it has a ship in/to a shady port),
4 % poach, 6 % attack (conqueror 18 %), poach and attack times the style's `attack` (Shark ×2.5, Gambler ×1.3,
Pioneer ×0.8, Old firm ×0.5; attack at most `AI_ATTACK_MAX` 33 % a month), each only if cash > 3–4× price.
The rival card (Victoire → Concurrents) shows each computer rival's style, so a Shark's attacks are no surprise.
