# The QA team — does the game hold?

Clement's ask (2026-12-29): « how do we set up a QnA team so we extensively test the game's resilience? », and his pick
the same day: « Full team plus safety net ». The profiles in [profiles.md](profiles.md) say whether the game is good and
fair; this team says whether it **holds**: no crash, no lost game, no wrong figure or text, no button that lies.

Three robots (scripts, no tokens), two AI testers, one safety net in the game itself.

| Who | What it does | Where | One run |
| --- | --- | --- | --- |
| **Marathon** | Plays whole games in a human's seat, no screen: a different home port, advisor, difficulty, road and length each time, one to three named leaders as rivals, one game in six with a player who drops out, one in eleven with two players. Watches for errors, impossible numbers, holes in a text, French left in the English version, slow hours, and a reloaded game that doesn't go on like the original | `tools/qa/marathon.mjs` | 2 to 5 min for 3 years, about 10 min for 10 years, one core |
| **Gremlin** | Presses anything in the real game, in a browser: buttons, keys, drags, resizes, language, main menu and back. Old saves and new games, five screen sizes. Every press is written down so a crash can be replayed | `tools/qa/gremlin.mjs` | 4 to 5 min a session, one core |
| **Saboteur** | Damages what surrounds the game (cut saves, full or forbidden storage, two tabs, false files), pushes a game to the extreme (broke, no ship, 120 ships, every event at once), opens every page of every old save, and replays the screen bugs already fixed (`tools/qa/screens.mjs`) | `tools/qa/saboteur.mjs` | 15 to 60 s a trial |
| **Detective** | An AI that reads the code written since the last hunt and proves each fault with a small script | [briefs/detective.md](briefs/detective.md) | about 1 hour |
| **Customer** | An AI that plays without knowing anything and writes down whatever looks wrong: a figure that doesn't match, a button that does nothing | the Newcomer's brief ([briefs/newcomer.md](briefs/newcomer.md)), asked for faults instead of feelings | about 270 actions, 1 hour |
| **Safety net** | In the game players have: an error no longer stops it, a copy from before is kept, the player gets a report to copy ([01](../mechanics/01-architecture.md), « When something breaks ») | `web/js/ui/safetynet.js` | always on |

## When

- **At each release, first: `node tools/approvals.mjs`** (a few seconds), before merging any branch: a PR without Clement's yes stays out (`CLAUDE.md`).
- **At each release: the robot round, 15 minutes**, once the bundle is merged locally and before its full `npm test`:

  ```sh
  W=$(git rev-parse --show-toplevel)/web; O=/tmp/qa-round; mkdir -p $O
  setsid nohup node tools/qa/marathon.mjs --games 8 --from $RANDOM --years 3 --jobs 2 --web $W --out $O/marathon > $O/marathon.txt 2>&1 &
  setsid nohup node tools/qa/gremlin.mjs --sessions 3 --minutes 4 --jobs 1 --from $RANDOM --web $W --out $O/gremlin > $O/gremlin.txt 2>&1 &
  setsid nohup node tools/qa/saboteur.mjs --only écran --jobs 1 --web $W --out $O/saboteur > $O/saboteur.txt 2>&1 &
  ```

  `--from` changes the draw, so each release meets games nobody has played yet. Read the three `.txt` files: each ends
  with its list of faults, the number of times and where. A crash or a lost game holds the release; the rest goes on the
  list for the next one.
- **The big hunt**, only when Clement asks (about 2 hours): Marathon 66 games, Gremlin 12 sessions, the whole
  Saboteur, one or two Detectives on what is new, one Customer. Worth it after several releases with new systems.
- Nothing here runs in CI, except the small checks below.

## After a fault

1. **Reproduce it** on the released version, and read the cause in the code. A robot's finding is a lead: some are
   false alarms (an extreme state no player reaches is marked « fabriqué »).
2. **One list for Clement, worst first**, in plain words: what the player sees, and when. Rules he may want otherwise go
   apart, under « Your call »: they are not bugs.
3. **Fix the cause**, not the place where it shows.
4. **Leave a small check behind**: a fault in the rules in `tests/qa-bugs.test.mjs` (npm test, CI, 10 seconds), a fault
   on screen in `tools/qa/screens.mjs`. Run it on the old version too (`QA_WEB=…`, `--web …`): it must fail there. A check
   that passes on both proves nothing (three of the first ten did, and were rewritten).

## Running them

- `--web path/to/web` tests any version: make a worktree (`git worktree add --detach /tmp/x <ref>`) and never run a long
  round on the folder you are editing.
- Replay one Marathon game: `--one K` with the same `--years`. `--keep` also writes each game's last day.
- Leave one core free, or the sessions in the browser get slow and report false delays. Times are counted in processor
  time for that reason.
- Start long rounds with `setsid nohup … &`: a shell command is cut after some minutes.

## Lessons

- **Marathon must seat the named leaders** (`castLeaders`), as the new game screen does. Its first version had plain
  computer companies and could not meet the advisor freeze of v0.104 to v0.110.
- **A good player hides bugs.** That freeze only hit a player far behind; hence the player who drops out.
- A reloaded game is compared with a copy, not with the running game: the leaders keep the day's sums in memory, and
  doing them again changes their choices without losing anything.
- `general-purpose` agents receive `CLAUDE.md`; for a Customer who knows nothing, use an agent type that doesn't.
- The cloud machine stops a few minutes after a Claude thread ends its turn, and every robot with it (2026-12-29: three games of ten
  years lost). Stay in the turn until they finish, or keep each run short. A game of ten years takes 4 to 15 minutes, three at a time.

## Hunts so far

| Date | Version | Found |
| --- | --- | --- |
| 2026-12-29 | v0.111 | 18 faults and a dozen wrong texts; one could stop an ordinary game (the newspaper opened during the summer of the distress calls); all fixed for v0.112 ([changelog](../changelog.md)). Played again on the corrected version: 54 whole games, 4 Gremlin sessions, 34 old saves, 30 extreme situations; the only error left was the newspaper, fixed since |
| 2026-12-29 | v0.112 (release round) | 8 whole games of three years, 3 Gremlin sessions (3,855 presses), 11 screen checks: nothing |
| 2026-12-29 | v0.113 (release round) | 8 whole games of three years, 3 Gremlin sessions (4,297 presses), 11 screen checks: no fault. One false alarm (a name that changes with the language: Marathon now registers the names as the game does), and one hour of play in September 2029 at 1.0 s instead of 0.6: sea routes searched again since the game no longer keeps every search; from a save just loaded the same hour is faster than in v0.112 (1.6 s instead of 2.6) |
| 2026-12-30 | v0.114 (release round) | 8 whole games of three years, 3 Gremlin sessions, 11 screen checks: no fault. One false alarm: « voyage of more than 200 days » in the old save `v5-bundle36`, where pirates have held a coaster since ten months before the save, because the test player never answers their ransom; v0.113 does exactly the same |
| 2026-12-31 | v0.115 (release round) | 8 whole games of three years, 3 Gremlin sessions (5,438 presses), 11 screen checks: nothing new. One old fault, the same in v0.114, left for the next release: a ship held by pirates whose ransom is left unanswered for a whole year sails on and arrives (`stalledUntil` in `sim/piracy.js` ends after 365 days), but `hijacked` stays on her; paying the ransom then takes the money and fails (`resolveHijack` writes on a voyage that is over), again at each click. The comment there says « held until paid »: hold her for as long as `hijacked` is set, and clear it at loading on a ship already in port. Fixed in v0.116 |
| 2026-12-31 | v0.116 (release round) | 8 whole games of three years, 3 Gremlin sessions (5,966 presses), 11 screen checks: no crash. One small old fault, the same in v0.115: a bankrupt player who keeps watching read « Your size: ×NaN theirs » on the Sole Master page (`canTakeover` gave no size for a bankrupt buyer). Fixed in v0.116, with a check. The ransom of v0.115 is fixed too |
| 2027-01-01 | v0.117 (release round) | 8 whole games of three years, 3 Gremlin sessions (4,499 presses), 11 screen checks: no fault |
