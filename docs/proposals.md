# Showing something to the owner: the proposal page and the camera

Every idea, drawing, screen, film, sound or text shown to the owner for a decision goes on **one kind of page**, fed by **one camera** that
photographs the real game. Owner's ask, 2027-01-02: « a framework to propose ideas or samples [...] something that every agent working on a
design thing could use ». The model is the film review of 23 December 2026 (161 films, all approved there).

You fill in words and pictures. You never write or change the page itself: `tools/propose/page/` is the same for everyone.

## The five steps

```
node tools/propose/propose.mjs new <folder> "Title"      # proposal.json (the words) and shots.json (the pictures), ready to fill
node tools/camera/shoot.mjs <folder>/shots.json          # the real game, today and new, Firefox and Chromium
node tools/propose/propose.mjs build <folder>            # checks, assembles <folder>/site, photographs the page
```

1. **Folder**: `/mnt/project-files/design/<subject>/proposal/`, so that it outlives your thread.
2. **Pictures, then build.** `build` refuses what the owner has complained about before (no picture of today, too many options, long sentences,
   an earlier version gone) and prints two pictures of the page. Look at them, and at the pictures in `shots/`, before anything else.
3. **Publish** the files of `<folder>/publish.json` with `publish_files` (title = the page's title, icon `picture`), then `declare_capabilities`:
   `{"comments":{},"db":{"rules":[{"path":"answers","read":"view","write":"admin"},{"path":"replies","read":"view","write":"admin"}]}}`.
   Then `node tools/propose/propose.mjs published <folder> <link>`, each time: the tool remembers what the owner has seen. Write the link in your
   topic note. One subject keeps **one link** from the first drawing to the release: always republish, never a second page.
4. **Answers** reach the thread that published the page, as a comment, so the thread that owns the subject publishes it. They are saved in the page's
   database (below). The page asks the question itself: no decision card on top, one short message with the link. Write what you do about a note in `replies/<item>`.
5. **When you redo it**, run `round` first, then shoot only the new version (`--version new`), build and republish. `round` moves what was shown to
   « 1st », « 2nd »…, one click away for ever, and the page asks again.

**Two different yeses.** `"stage": "idea"` (a drawing, a prototype) shows « Build it »: the owner wants it built, nothing more. When it is built in your
branch, `round <folder> --built` (with `--picked <option>` if there were several) turns the page to « Approve »: only that one means the result is
validated and may go in a release. A pick, a request or a note is never an approval. That yes goes, with its words and date, in the PR's section
« Clement's yes » (project memory, note `approval-record`); the question itself gets its row on the page « Waiting for you » (note `waiting-page`).

## proposal.json

| Field | What it holds |
| --- | --- |
| `title`, `idea` | What it is about; the one idea you defend, in one or two short sentences |
| `ask` | The owner's exact words (`words`) and their date (`when`) |
| `stage` | `idea` or `built`, for the page or for one item |
| `unseen` | What you did not check, in plain words (« your PC ») |
| `items[]` | One per decision: `id`, `name`, `line` (what the player sees, one sentence), `section` to group many |
| `items[].options` | Nothing for a single proposal. Two at most, three for drawings: `{ "id", "name" }`, the id being the version's name in `shots.json` |
| `items[].views[]` | The situations. The first is the large picture. `shot` (its name in `shots.json`), `name`, `line`. Show the hardest cases, not only the pretty one |
| `items[].views[].pictures` | Without the camera: `{ "today": "a.webp", "new": "b.webp" }`. Also a film (`.webm`, `.mp4`), a sound (`.mp3`), a live drawing (`.html`, one self-contained file, with `w` and `h`), or words (`{ "text": "…" }`) |
| `items[].today` | `"nothing"` when the game has nothing like it today; otherwise today's version is required |
| `items[].mine` | What you decided that the owner did not ask for, one sentence each. An empty list says « nothing » |

`earlier` and `round` are written by the tool.

## The camera

```
node tools/camera/shoot.mjs --open fleet --out /tmp/photos                                # one screen of the released game, 30 seconds
node tools/camera/shoot.mjs --open office,,finances --over my-prototype --focus "#panel"   # the same, beside a prototype
```

It opens the real game from a save, in the owner's own look (« Captain's choice ») at 2560 × 1440, time stopped, windows closed, always at the same
hour, with the living water a player with a graphics card sees. Firefox gives the pictures shown (the owner plays in it); Chromium checks them
(`shots/check/`), and the difference is measured on the part that changes. Firefox installs itself the first time. `shots.json` holds a series:

| Field | What it holds |
| --- | --- |
| `save` | A file, or a name from `tests/saves/` |
| `versions` | `{}` = the released game (`origin/main`). `{ "over": "folder" }` = files laid over `web/`. `{ "ref": "origin/branch" }`, `{ "web": "path/web" }`. `first`: code run before the game loads (a switch between two options) |
| `shots[]` | `name`; `open` (`"fleet"`, `"port,rotterdam"`, `["ship", 12, "escale"]`); `do` (code run on the save, before the map is painted: `app`, `state`, `co` = your company, `imp('ui/x.js')`); `click`, `hover` (selectors); `then` (code run last, 0.6 s before the picture: what blinks or pops up); `dark`; `look`; `size`; `view` (`[lon, lat, zoom]`); `keep` (leave windows and bubbles open); `wait` (ms) |
| `shots[].focus` | The part that changes: a selector or `[x, y, width, height]`. Shown under the large picture at its real size, without loss |

`--only <shot>` and `--version <name>` retake one picture. For a script of your own, import `openGame` from `tools/camera/game.mjs` instead of writing
another server and another browser launcher. What it does not replace: the owner's own computer (speed, sound, a real graphics card).

## The saved answers

Two collections in the page's database, one writer each; read them with `db_list`:

- `answers/<item>`, written by the page: `{ item, name, log: [{ at, did, stage, round, option, optionName, text }] }`. `did` is `yes`, `undo` or
  `note`. The log only grows: every yes keeps its date (`at`, ms), what was picked and at which stage. An approval is `did: "yes"` with
  `stage: "built"`, not followed by an `undo` or a `note` of the same round.
- `replies/<item>`, written by you: `{ log: [{ at, text }] }`, the whole log each time. One short sentence: what changed, or why not.

## Owner's words behind it

- « Can you add an approved button on the page, so we know where we are and a text box so i can write the advice to tweak it? » (2026-12-23): one
  decision under each thing, and the count at the top when there are several.
- « i cannot come back and see the previous one »: earlier versions stay, one click away; the page always opens on everything.
- « when did i validate your bars? » (2027-01-02): « Build it » and « Approve » are two buttons, never one.
