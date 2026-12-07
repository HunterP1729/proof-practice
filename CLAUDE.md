# Proof Practice

This is a static site (HTML, CSS and ES-module JS). It has no build step and no backend.

- **Tests:** `node --test "tests/*.test.js"`. Node lives at `C:\Program Files\nodejs`, which is not on the Bash PATH. The tests import `data/*.json` directly. Content mistakes fail `tests/content.test.js`, so run the tests after every content edit.
- **Preview:** `python -m http.server 8000`. ES modules don't load from `file://`.
- **Logic and UI:** keep logic in the pure modules (`definitions.js`, `proofs.js`, `progress.js`, `tex.js`, `util.js`) so it stays testable. DOM code goes in `ui-*.js` and `app.js`.
- **Globals:** KaTeX and SortableJS are vendored classic scripts. They load as globals (`katex`, `Sortable`) before the module runs.
- **Content is original wording**, not text from the textbook. Keep it that way, and don't publish this repo with copied book text.
- **JSON math:** double every backslash (`\\in`). A single backslash, such as `\t` in `\times`, becomes a control character. The validator catches this.
- **Styling:** "night-shift graph paper": a notebook grid, Silkscreen pixel headings, IBM Plex Mono body, notched 8-bit buttons, ∴ motif. Dark is a plum night sky with pixel stars; light is cream graph paper. Colours are tokens on `:root`, with a dark theme for `prefers-color-scheme` and for `data-theme="dark"`.
- **Farm game:** practice screens report results only through `ctx.reward(event)` (see `js/game.js` for the event shapes). Keep scoring rules in `game.js`, where they're tested.
- **Sprites:** sprites are text grids in `js/sprites.js`, and `tests/game.test.js` checks that every row is the same width. New art gets shown to the user as a PNG before it goes in.
- **Desktop:** `electron/main.js` serves the app over `app://proof-practice`, because modules and `fetch` fail on `file://`. That origin is where `localStorage` lives, so don't change it, or users lose their progress. `window.prompt` doesn't exist in Electron; use inline inputs. Releases are built by `.github/workflows/release.yml` when a `v*` tag is pushed.
