# Tester profiles — one catalogue

Owner's ask (2026-12-18): one structured, documented set of AI testers, so a test is run by **picking profiles by
name**. It merges the four expert bots (2026-12-09 onwards), the five Magic player types of the persona playtests
(2026-11-28, replayed 2026-12-01), the exploit hunters (2026-12-05) and the outside designer (2026-12-17). Owner's
pick 2026-12-18: a roster of twelve named profiles on three shelves.

Nothing here runs in CI, and nothing runs without Clement's go.

## How to ask for a test

A request names the **profiles**, **how much** (seeds for bots, game years for agents) and the **version** (main, a
branch, a bundle). The thread answers with the cost before anything starts. Examples:

- « Expert game, 8 seeds, main » → eight games of the four expert bots against each other.
- « Timmy and Melvin, 3 game years, branch X » → two blind agents, one game each.
- « Johnny aiming at legend » → a player type with its aim swapped for this test.
- « Exploit hunt, money and victories, v0.049 » → two hunters.

## The profile card

| Field | What it says |
| --- | --- |
| Who | What this player loves and what bores them |
| Knows | **Blind**: the screen only, never docs, code or project files. **Expert**: every rule, as a bot that reads what the screens show. **Code**: reads the code to prove a flaw (hunters only) |
| Long-run aim | The victory it builds toward, and when it turns to it |
| Plays as | **Bot**: a script in a player's seat; fast, many seeds, numbers. **Agent**: an AI playing the real screen at 2560 × 1440 through `tools/playtest/`; slow, one game, how it feels |
| Reports | What comes back to Clement |
| Cost | Size of one run |

## Rules every profile keeps

1. **An expert game is the four expert bots playing each other, nothing else** (`play.mjs --path all`). The game's own
   rivals never sit in one (owner, 2026-12-16: the old leaning AIs are "outdated"; a run that mixed them gave a wrong
   headline). Agents do meet the game's rivals, as a real player does.
2. **Blind profiles never read docs, code, tools, tests or the project folder** (owner, 2026-12-18). Their brief carries
   no rules: they learn from the screen, tooltips, the tour and the advisors. Say it in every brief.
3. **An aim is a long-run goal.** Every profile plays to win the game: it builds a sound company first and turns to its
   path when that makes sense, never chasing one gauge from day one. Profiles not aiming at the most respected company
   or the shadow fleet play neutral: a discreet parcel now and then, an embargo deal when it pays (owner's stance,
   2026-12-18).
4. **Nothing runs without Clement's go.** Each request names the profiles, how much, and the cost (minutes, tool calls).
5. **Every report reaches Clement as an attached file or an artifact link** (he cannot open project-folder paths). Raw
   files go to `/mnt/project-files/playtests/<date>-<what>/`.

## Shelf 1 — Experts (bots)

Four bots in a player's seat, one per victory: they act only through the player's actions, read risks from the same
functions the cards use, and get nothing the AI gets for free. They play like a Spike who knows every rule. Code
`tools/experts/`, playbooks and results [../balance/experts.md](../balance/experts.md).
Since 2026-12-24 `--new` seats the new experts (mechanics doc 16, « The new experts »), the rivals of Hard and Very hard;
without it, the first ones, the rivals of Easy and Normal.

| Profile | Who | Knows | Long-run aim | When it turns to its path | Plays as |
| --- | --- | --- | --- | --- | --- |
| 🚩 Sole master expert | Plays the numbers to win | Expert | Seul maître à bord | Grows on the best yields from day one; sea bonus on voyages it can reach; saves for a buyout from 70 % of office level 5 | Bot |
| 🌟 Most respected expert | Plays the numbers to win | Expert | La plus respectée | Grows with anything that pays until office level 3 or year 2.5, then a clean fleet only | Bot |
| 🏆 Legend expert | Plays the numbers to win | Expert | Compagnie légendaire | First three ships for money, then one missing ship family per purchase, then the fifth record most within reach | Bot |
| 🗡 Shadow fleet expert | Plays the numbers to win | Expert | La flotte fantôme | Shadow lender and dark work from the first months; its first five ships bought on yield alone | Bot |

- **Reports**: who won and when, each expert's milestones (ships, office levels, deeds, records, blacklist, stars), a
  monthly sheet (`--out`).
- **Cost**: one 14-year game takes 1 to 3 minutes on one core (it stops at the first victory); twelve to sixteen games
  take about 5 to 6 minutes on four cores.
- **Expert game** (the only form that counts as one), here eight seeds, four at a time:

  ```sh
  mkdir -p /tmp/experts && seq 1 8 | xargs -P 4 -I{} node tools/experts/play.mjs --path all --seed {} --years 14 --out /tmp/experts/all-{}.json
  ```

  `--path X` (one expert against three of the game's rivals) exists to debug a bot; it is never an expert game. To play
  a branch, run the same command in a worktree of that branch.
- **Analysis report** (the experts or the computer leaders, month by month, graded on role, decisions and
  opportunities, with patterns across games): `node tools/analysis/run.mjs --path all|leaders --seeds 1-8`, guide
  [analysis.md](analysis.md).

## Shelf 2 — Player types (blind agents)

The five Magic player types. Each plays one real game through the screen, blind, against the game's own rivals, and
says how it felt. Brief: [briefs/blind-player.md](briefs/blind-player.md) followed by the profile's own file.

| Profile | Who | Long-run aim (default) | Watches for | Brief |
| --- | --- | --- | --- | --- |
| Timmy | Big moments: the biggest ships, scenes, level-ups | Seul maître à bord, once the fleet is big | Do big purchases feel big; are rewards worth chasing | [timmy.md](briefs/timmy.md) |
| Johnny | Clever combos, a company with its own identity | La flotte fantôme, by his own route | Can he build his own engine; is the risk readable | [johnny.md](briefs/johnny.md) |
| Spike | Winning, finding the strongest play, then breaking it | The path he judges fastest after year 1 | Numbers before decisions; dominant plays | [spike.md](briefs/spike.md) |
| Vorthos | Story, flavour, a world that holds together | Compagnie légendaire | News, names, places, honours that tell a story | [vorthos.md](briefs/vorthos.md) |
| Melvin | Clean rules that fit together | La plus respectée | Rules that explain themselves; screens that agree | [melvin.md](briefs/melvin.md) |

- **Knows**: Blind. **Plays as**: Agent.
- **Reports**: likes, pains (tagged with the owner's rule they break), what the game never told them, one wish, the
  best screenshot; under 400 words, plus `report.md` and `log.md` in its folder.
- **Cost**: about 60 tool calls and 1 to 3 game years per leg; a full game to a victory takes several legs.

## Shelf 3 — Specialists

| Profile | Who | Knows | Long-run aim | Plays as | Reports | Cost | Brief |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Newcomer | First time at a game like this; the first two game years, tour on | Blind | None: notices whether the game makes it want one | Agent | Where it got lost, what it never understood, when it would have quit | About 60 tool calls | [newcomer.md](briefs/newcomer.md) |
| Outside designer | Senior game designer with fresh eyes, still playing to do well | Blind | None (free play) | Agent | Design verdict: what works, what drags, what is missing, top 5 changes | About 150 tool calls | [outside-designer.md](briefs/outside-designer.md) |
| Exploit hunter | Breaks the game on purpose, in one area: money, rules, trade or victories | Code | None | Agent with scripts | Exploits proven on 3 seeds and 2 home ports, the rule that allows each, what held up | About 50 tool calls | [exploit-hunter.md](briefs/exploit-hunter.md) |

The **QA team** (three robots, the Detective, the Customer) looks for faults, not for opinions: [qa.md](qa.md).

The outside designer stays on the shelf: after the 2026-12-17 run Clement found it unhelpful and weak at the game.
Send it only when he asks for it by name.

## Not test profiles

The game's own rivals (leanings conquérant, vertueux, bâtisseur, ombre, neutre and their play styles, `sim/ai.js`,
`data/aistyles.js`) are opponents, not testers. The tests in `tests/` and `tools/balance/` that play them
(`victories.test.mjs`, `compare.mjs`) measure the AI economy, not what a player gets out of a path.

## Launching agent profiles

1. **The version**: `git worktree add /tmp/pda/game <ref>`. Copy the harness out of the repository so a blind agent
   is never handed a repository path: `cp -r tools/playtest /tmp/pda/harness`.
2. **The brief**: `briefs/blind-player.md` then the profile's file (hunters: `exploit-hunter.md` alone), with the
   CAPITALS filled in: `PROFILE`, `PORT` (one per agent, e.g. 9411+), `DIR` (`/tmp/pda/<profile>`, created empty),
   `HARNESS` (`/tmp/pda/harness`), `WEB` (`/tmp/pda/game/web`), `HOME`, `YEARS`, `LANG`, `BUDGET`; hunters also
   `GAME` (`/tmp/pda/game`), `REF`, `AREA` and `ALREADY_KNOWN`. The agent gets this text and nothing else.
3. **One agent per profile**, at most four at a time on four cores, each with its own browser on its own port.
4. **Legs**: an agent runs out of context at about 130 tool calls. Give it a leg of 60 to 100 calls; it saves the game
   (`savefile`) and writes a Handover in `DIR/log.md`; the next leg starts from `loadfile` and that log only.
5. **After**: copy each `DIR` to `/mnt/project-files/playtests/<date>-<what>/`, write one page for Clement (a Claude Doc
   or an artifact) and send him the link.

## Lessons from past runs

- Start the harness with `setsid nohup … &`: a background shell command is stopped after 30 minutes and the game is
  lost with it.
- The harness autopilot plays with the game's rival AI and hides windows and films (crew points left unspent, the end
  screen never seen): never for blind agents; hunters and set-ups only, and said in the report.
- Blind agents that were allowed one mechanics doc stopped being blind and burned tokens (2026-12-18). The blind brief
  forbids every file outside its own folder.
- `eval` changes what a player would feel: hunters may use it, and say so; blind agents never.
- An expert run mixed with the game's rivals gave a wrong headline (2026-12-16): only `--path all` games count.
- Personas run as background agents cost about 45 tool calls and 10 minutes each for a short leg (2026-12-01).
