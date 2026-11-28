# Changelog

What each release changes for players, newest first. Every release bundle adds its entry here, bug fixes
included (owner's rule, 2026-11-28). Releases before v0.010 are listed by their bundle PRs in git history.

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
