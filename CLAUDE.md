# Port d'Attache — design rules for this project

**Start here:** `docs/mechanics/README.md` maps every game mechanic, its code, its constants and how
the systems connect. Read the relevant file there before exploring the code.

**Docs in the same PR (owner's rule):** a PR that changes a mechanic, a constant, where something sits in the
UI (a button, tab or panel that moves), or adds a code file updates the matching `docs/mechanics/` file in that
same PR, or says in the PR body why none is needed (PR template checkbox). At release, the bundle thread checks
every included PR for this and fixes small gaps in the bundle.

**Clement's yes, in the PR (owner's pick, 2027-01-02):** a PR that changes the game carries the owner's exact words of approval, their date
and the message id, in the « Clement's yes » section of the PR template. A yes covers what the owner had seen when saying it, not a later,
different version. An ask is a yes to what was asked, not to a rule, a number or a look you added; silence is never a yes. Ask, and keep the
line « Still needs a yes » until the answer comes. At release, `node tools/approvals.mjs` says which PRs stay out; the bundle thread opens
each message it lists, compares the words, and tells Clement the « Told, not answered » lines before the merge.

**Changelog (owner's rule):** every release bundle adds its entry to `docs/changelog.md`: what is new and every bug
fix (symptom for the player, cause, guard against a repeat). A screen whose words changed says how many it had before
and after, in one short line (owner's pick 2026-12-29, `docs/conventions.md`).

**Where the rest lives (owner's pick 2026-12-17: this file holds the rules every task needs; each system's design picks
live once, in its doc):**
- Every tuning knob and its file: `docs/mechanics/README.md` → « Where do I change… » (quick lookup), and `docs/mechanics/knobs.md` (all of
  them, file by file). That page is written from the comments in the code: comment the new knob, then run `node tools/knobs.mjs`.
- The owner's design picks for each system: the « Owner's design notes » section at the end of its mechanics doc (table
  under Balance below). Read it before changing that system: a pick written there outranks your own idea of balance.
- Balance lessons (what a measured run taught, and the guard): `docs/balance/lessons.md`; results: `docs/balance/history.md`.
- Interface, art, text and English conventions: `docs/conventions.md`; code rules: `docs/code-health.md`.
- Who the characters are (advisors, rivals, the Mafia, the captain) and what the films tell: `docs/lore/README.md`. Read it before writing a line
  for a character or a film.

This is a **management game**. Balance and player agency come before realism.
Every design or balancing choice must be checked against these rules (set by the
project owner):

1. **No hidden crucial risks.** The player must never suffer a *major setback*
   (losing a ship, an uninsured loss, a detention, a seizure, a large fine or
   claim) from a risk they could not know about. Such risks must be visible
   *before* the decision that exposes the player to it: show the probability
   or level, the consequence, and how to avoid it. Small speed bumps from time
   to time (a short breakdown, a minor delay) are fine without warning.
   Critical information scattered across ships and ports is gathered in the
   **important notifications** panel.
2. **No forced chores.** Don't make the player do things they don't want to
   do. When the game imposes a consequence, offer a choice in how to face it
   (e.g. a detained ship can be repaired or sold on the spot).
3. **No dominant strategy.** Several strategies must stay viable (small
   flexible ships, bulk, tankers, containers, giants, old cheap ships vs new
   ones, contracts vs trading, different home ports), with none clearly
   championing the others. Context-dependent opportunities are good: a strategy
   may shine in a given market phase or region, as long as no option is always
   the most efficient play.
4. **Choices, not traps.** Options that look attractive must carry visible
   trade-offs (cheap old ship = more incidents, more repairs, inspections).

## Balance

Do **not** balance while features are being built: balancing something that
new features will unbalance is wasted work, and the features themselves will
be the tuning tools. During development, only check correctness (no crash, no
NaN, the simulation runs, saves load). Balance is tested and tuned once, at the
end, with the tools below.
Intended strengths to preserve: general cargo ships (small, flexible holds)
will be the best tools for grey and black trade.

Feature order agreed with the owner: 50 ports → pollution → grey/black trade
→ equipment → piracy (simple: defence vs boarders → result) → full balance pass.

### Balance tools (final pass only — not run in CI)

- **Comparing versions** (what a change does to players): `node tools/balance/compare.mjs --ref main=origin/main
  --ref pr=origin/<branch> --suite full` runs population, strategies, fleet and victories on the same seeds for
  each version and writes a side-by-side report. Process, metrics and how to read them: `docs/balance/README.md`;
  past reports in `docs/balance/reports/`.
- **Expert players** (what someone who knows the rules gets out of each path): `node tools/experts/play.mjs --path
  domination|reputation|legend|shadow|all --seed N`, one expert per victory in a player's seat (`docs/balance/experts.md`).
- **Analysis report** (what each computer leader or expert did month by month, graded on role, decisions and
  opportunities, with patterns across games): `node tools/analysis/run.mjs --path leaders --seeds 1-8`, guide
  `docs/testing/analysis.md`.
- **Tester profiles** (who to send for a test, picked by name: four expert bots, five blind player types, newcomer,
  outside designer, exploit hunter; their briefs and the browser harness `tools/playtest/`): `docs/testing/profiles.md`.
- **QA team** (does the game hold: three robots, two AI testers, the 15-minute robot round at each release, a small check
  left behind by each fixed bug): `docs/testing/qa.md`.
- `node tests/fleet.test.mjs` — every ship model profitable in a normal market.
- `node tests/strategies.test.mjs` — no strategy dominates across seeds; each
  one wins in some markets.
- `node tests/sim.test.mjs 3 12345` and a 10-year run — no NaN, AI neither
  runaway nor bankrupt (takeovers are counted apart).
- `node tests/victories.test.mjs 13 1,2,…` — AI-only games (one company per leaning) stopped at the first
  victory: when it comes and which path wins (target below).
- Tuning knobs: `docs/mechanics/README.md` (« Where do I change… », then « Every tuning knob » by subject) and `docs/mechanics/knobs.md` (all).

### Owner's design notes, by system

Each system's picks (with the owner's words and dates) are at the end of its mechanics doc, « Owner's design notes »:

| System | Doc |
|---|---|
| Victories (four paths; sole master « Maître des mers »; the office, medals, warnings) and the advantages of the honours | [15](docs/mechanics/15-victories-honours.md) |
| Takeovers (the size rule) and campaigns against a rival | [14](docs/mechanics/14-rivalry-takeovers.md) |
| Reputation: trust 🤝 and virtue 💚, who reads which | [13](docs/mechanics/13-reputation.md) |
| Home-port bonuses and the port review (one perk per port) | [03](docs/mechanics/03-home-ports.md) |
| Head-office costs past twelve ships; the shareholders' pact (yearly promise, ship limit, bank ceiling) | [12](docs/mechanics/12-finance-bank.md) |
| Blacklist, dark jobs, the Mafia's stars, the VIP passenger | [11](docs/mechanics/11-grey-black-trade.md) |
| Order of the seas and the maritime council | [10](docs/mechanics/10-world-events.md) |
| The Seven Seas Trident (yearly challenge hosted by the advisors): what he turned down, the prizes | [19](docs/mechanics/19-trident.md) |
| Rival play styles and misses by difficulty | [16](docs/mechanics/16-ai.md) |
| Standing orders, ice (rule 1), map routing | [08](docs/mechanics/08-voyages-routing-ice.md) |
| Ship readability (broker cards, scales, cranes, single-hull tanker) | [07](docs/mechanics/07-ships-crew-equipment.md) |

Victories, owner's rules for balancing them (2026-12-07): the time limit still decides if nobody wins; simplify while
balancing (remove a rule or move an existing number, and say what the player has to learn), and never slow a victory
with waiting time (« the player just has to hold, the gameplay becomes very passive »): a slower path must give the
leader more to do.

### Final balance pass (done) — targets to preserve

Full results and their history: `docs/balance/history.md` (add new runs there, not here). Targets: population runs
(5 years, 96 companies) with no bankruptcy and every home port viable; no strategy dominant over 16 seeds (each wins
some markets); every ship model profitable; AI-only victory games won about half the time, first victory around
year 9–10, no victory path dominating; 10-year runs: no AI goes bankrupt (a rival bought out is the domination path at
work, not a failure: `tests/sim.test.mjs` prints the two apart; seeds 1 and 2 lose one or two companies to takeovers on v0.013 too).

## Conventions

Details for each point (map, ship art, menu, office, medals, logo, fonts, credits, icons): `docs/conventions.md`.

- **Code health:** read `docs/code-health.md` before adding a helper, a setting or a saved field. Sums through
  `sim/format.js`, money booked with `book(state, …)`, storage only through `ui/storage.js`, a new saved field gets a
  default in `fillDefaults` and released saves in `tests/saves/` keep loading. `node tools/code-check.mjs` (npm test, CI)
  enforces the mechanical rules (dead code and styles, import loops, every simulation module loading on its own, file and function sizes).
- **Which file draws what** (panels, ship sheet, notices): `docs/code-health.md`, « How the screen code is cut ». One file per subject, 600 lines
  at most; a new notice goes in its `ui/notes-*.js`, a new page in its own `ui/panel-*.js`.
- **Speed on small machines** (owner, 2026-12-29): `docs/code-health.md`, « A game that stays light ». Films and moving pictures run on
  `nextFrame` (`ui/pace.js`), not `requestAnimationFrame`; nothing heavy in the loop; what is kept in memory says when it goes.
- In-game text is French; code comments in French. Every French text that reaches the screen gets its English entry in
  `web/js/i18n/en.js` in the same change; `node tools/i18n-check.mjs 0` checks it in a few seconds. Write templates
  plainly (`à ${port}`, `du ${ship.name}`), never glue French with `+`, never retype a number a knob holds.
- Vanilla JS ES modules, no build step (`web/`). Desktop first (`docs/code-health.md` rule 13).
- Interface size: one reference format, 16:9 at 2560 × 1440 (the owner's screen); check every screen change there first,
  then 1920 × 1080, 2560 × 1600, 3440 × 1440 and, for the map and the side panel, 3840 × 1080. Write
  `calc(N * var(--vw))` / `var(--vh)`, convert screen coordinates with `localRect()` / `viewport()`, size a canvas
  with `pixelRatio()`; anything drawn at a point of the world goes through `eachCopy` in `map.js`.
- Art: pixel styles only (ships from `SHIP_ART`, the office, event scenes); both ship styles (fine and chunky) must keep
  working. Ask the owner for direction before drawing new art, a new family of icons or a new font.
- Guided first game (`web/js/ui/guide.js`): keep the stable markers (`data-guide="buy|accept|dest|sail|collect"`, panels'
  `data-tab`, rail `data-panel`) when reworking those buttons, or it silently loses its targets.
- Original game only: never reuse the name, art, music or screens of
  *Ports of Call*; keep only the general mechanics.
