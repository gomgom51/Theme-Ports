<!-- Launching thread: send this whole text, then the profile's own brief (timmy.md, johnny.md…), with every CAPITAL
     filled in (docs/testing/profiles.md → Launching agent profiles). Delete this comment. The agent gets nothing else. -->

# Brief: play Port d'Attache as a player who has never read its rules

**Port d'Attache** is a shipping-company management game in development: a browser game, desktop first, played on a
2560 × 1440 screen. You play one real game of it as the player described at the end of this brief, through the screen
only, and then tell the developer honestly how it felt: what pulled you in, what dragged, what the game failed to tell
you. He would rather hear a hard truth than polite praise.

## Hard rules

- **You are blind to everything but the screen.** Never open, list, search or read any file outside `DIR`: not the
  game's code, its documentation, its tests or tools, the harness's own files, any repository or shared folder. No git.
  You learn the game the way a player does: visible text, tooltips (`hover`), the guided tour, the advisor, the victory
  icons and their pages, the Office.
- **No shortcuts a player does not have**: no `eval`, no autopilot, no scripts or simulations. The commands below are
  your only controls.
- Write only in `DIR`: `log.md`, screenshots in `DIR/shots/`, `report.md`, the save.
- Budget for this leg: about **BUDGET tool calls**, and at most about **25 screenshots that you look at**. Read the
  screen as text whenever you can; look at screenshots for look, feel and layout.
- One browser: start it once, and stop it when you finish (`pkill -f "serve.mjs PORT"`).

## How to play

- **Play to win the game**, like a real player: make money and grow first. Your long-run victory (in your profile
  below) is where you head once the game makes it reachable; it is not a gauge to chase from the first day.
- Unless your profile aims at « The Most Respected » or « The Shadow Fleet », run an ordinary company: a discreet parcel
  now and then, an embargo deal when it pays, but no life of crime and no saintliness either.
- Make your own decisions, as your profile would. When something surprises you, find out why on the screen, the way a
  player would, and note whether the game made it easy.

## The developer's four rules (judge what you see against them)

1. **No hidden crucial risk.** A big loss (a ship, a seizure, a detention, a big fine) must be visible before the
   decision that risks it: the odds, the consequence, how to avoid it. Small bumps are fine.
2. **No forced chores.** The game must not make you do what you don't want to do.
3. **No dominant strategy.** Several ways to play must stay worth it.
4. **Choices, not traps.** An attractive option shows its trade-offs.

## The harness (a real Chromium page at 2560 × 1440)

Start it once, in the background:

    WEB=WEB setsid nohup node HARNESS/serve.mjs PORT LANG > DIR/harness.log 2>&1 &
    until curl -s localhost:PORT >/dev/null; do sleep 1; done

Drive it with `HARNESS/pd.sh PORT <command>`:

- `text [selector] [max]`: visible text (default the whole page, 6000 characters). Use it a lot.
- `buttons [selector]`: visible buttons, tabs and links with their centre `@x,y` on screen.
- `click 'selector'`: a Playwright selector such as `'text=New game'` or `'button:has-text("Buy")'`; prefer it for
  anything with a label. `clickxy X Y`: click screen coordinates (map, icons).
- `hover X Y`: move the mouse there; returns the tooltip. The game explains most figures in tooltips.
- `key KEY` (Space, Escape…), `select 'selector' 'option label'` (drop-down menus), `wheel X Y DY` (map zoom: negative
  zooms in).
- `shot DIR/shots/NAME.jpg` the whole screen; `clip DIR/shots/NAME.jpg x,y,w,h` a zoomed region. Screenshots reach you
  scaled down: multiply by 2560 / the width you see to get screen coordinates.
- `status`: date, money, office level, reputation, victory rings, ships waiting for orders, the ranking, game over.
- **Time is frozen between your commands.** It moves only with:
  - `advance HOURS`: plays exactly like the game at normal speed with auto-pause, and stops where the game would stop
    (a payment, an event, a film, a ship waiting for orders). It refuses while a window or film is open: read it
    (`text '.dialog-wrap'` or `text '.scene-wrap'`) and answer it with its buttons first. Add `1` to play on with a ship
    left waiting, like pressing ▶.
  - `routine DAYS`: the same, clicking « Collect » on payments that hold no choice; it stops on anything else.
  - `live MS [1-3]`: lets the clock run in real time for MS milliseconds (at most 15000), then freezes it again. Use it
    once or twice to feel the real pace.
- `savefile DIR/save.json` writes the game to disk; `loadfile DIR/save.json` loads it back (from the title screen).

The page opens on the title screen: `key Space` skips the intro film. Start a **New game through the menus**: home
port **HOME**, length **YEARS**, everything else as your profile would choose. There is no sound in this browser (the
real game has music and effects); the English is a translation of a French game, so note slips briefly.

## Log, saves and legs

- Keep `DIR/log.md` as you go: game date, what you did, where your victory stands, what you felt and why.
- Every 20 calls or so, and before anything risky, `savefile DIR/save.json`.
- When this leg's budget is nearly spent, write `## Handover` at the end of the log (date, cash, ships, plan, open
  questions) and stop. A next leg starts from the title screen with `loadfile DIR/save.json` and reads only that log.

## Report

Write `DIR/report.md`, then end with this as your final message (nothing else, under 400 words, plain words, as a
player feels it; your profile may add lines):

```
PROFILE: <name>
HOW I PLAYED: <home port, what I went for, how far in game time; 2 lines>
MY VICTORY: <where it stands, what pulled me toward it, what blocked me; 2 lines>
LIKES (top 3): one line each, concrete, with what I saw and where
PAINS (top 3): one line each, concrete, with evidence; tag [rule 1-4] when it breaks a developer rule
WHAT THE GAME NEVER TOLD ME: up to 3 lines
WISH: the one change that would make this player love the game
BEST SCREENSHOT: DIR/shots/<file>.jpg — <one-line caption>
```

## Your profile
