# Proof Practice

A study app for an intro-to-proofs course that follows Chartrand, Polimeni & Zhang, *Mathematical Proofs: A Transition to Advanced Mathematics* (4th ed.), chapters 1–6 and 9–10.

## Download

**[Get the latest release](https://github.com/HunterP1729/proof-practice/releases/latest)** and pick the file for your computer:

| Computer | File | First launch |
| --- | --- | --- |
| Windows | `Proof.Practice.Setup.x.y.z.exe` | The app isn't code-signed, so Windows shows "Windows protected your PC". Click **More info**, then **Run anyway**. |
| Mac (Intel or Apple Silicon) | `Proof.Practice-x.y.z-universal.dmg` | Drag the app to Applications. The first time, right-click it and choose **Open**. If macOS says it's damaged, run `xattr -cr "/Applications/Proof Practice.app"` in Terminal. |
| Linux | `Proof.Practice-x.y.z.AppImage` | Mark it executable (`chmod +x`), then run it. |

The app works offline and saves your progress on your computer.

![Proof Practice: ordering the steps of a proof, with Lemma the pig and the corn counter](docs/screenshot.png)

- **Definitions.** Two formats:
  - **Match:** drag five answers into place next to five prompts.
  - **Quiz:** multiple choice, answered with the keys 1–4.

  You can go term → definition, definition → term, or mixed.
- **Proofs.** Drag the premises, definitions, implications and conclusion of a proof into order, then check them.
  - **Hint** places the next correct step and shows the definition that step uses.
  - **Show proof** shows the whole proof.
  - Difficulty:
    - **Easy:** only the real steps, with labels.
    - **Normal:** adds wrong "distractor" steps.
    - **Hard:** distractors, and no labels.
- Pick chapters on the home page and filter proofs by technique.
- Progress is saved on your computer. Items you miss come up more often.
- **The farm.** Lemma, a black pixel pig, cheers you on.
  - Right answers earn **corn**, and answers in a row build a **combo** of up to ×3.
  - Corn raises your **farmer level**.
  - There are three **daily chores**, and finishing them all earns an egg.
  - Practising on consecutive days builds a **day streak**.
  - Each chapter's animal joins the **barnyard** once you've learned 70% of that chapter.
  - Click Lemma's name on the home page to rename them.

## Desktop app

Proof Practice runs as a desktop app built with Electron. Installers for Windows, Mac and Linux are on the repo's **Releases** page.

- **Windows:** the app isn't code-signed, so the first launch shows "Windows protected your PC". Click **More info**, then **Run anyway**.
- **Mac:** right-click the app and choose **Open** the first time.

Progress is saved on your computer.

```
npm run app      # open the desktop app from source
npm run dist     # build an installer for this OS into dist/
```

**Releasing.** Bump `version` in `package.json`, commit, then tag and push:

```
git tag v1.0.1
git push --tags
```

GitHub Actions runs the tests, builds all three installers and publishes the release (`.github/workflows/release.yml`).

## Running in a browser

It is a static site with no build step. ES modules don't load from `file://`, so serve the folder:

```
npm start        # python -m http.server 8000, then open http://localhost:8000
npm test         # node --test "tests/*.test.js"
```

## Content

All content is in `data/` and can be edited by hand. `npm test` validates it.

**`data/definitions.json`**

`{ id, chapter, section, term, definition }`. Math goes between `$…$` and is rendered with KaTeX. Backslashes must be doubled in JSON, for example `"$A \\subseteq B$"`.

**`data/proofs.json`**

`{ id, chapter, section, technique, statement, steps, distractors?, swappable? }`.

- `steps` is the proof in order. Each step is `{ text, kind, ref? }`:
  - `kind` is one of `assumption` (shown as *premise*), `definition`, `implication` or `conclusion`.
  - `ref` is a definition `id`. It is shown with hints.
- `distractors` are wrong steps that get mixed into the bank.
- `swappable` lists groups of step indices that may come in any order, such as `[[1, 2]]`.

This project isn't affiliated with the book's authors or publisher. The text is my own wording of the standard definitions and of proofs written in the book's style. It is not copied from the textbook, so check it against your copy and lecture notes.

## Layout

| Path | Purpose |
| --- | --- |
| `js/app.js` | Loads content, stores settings and switches views. |
| `js/definitions.js`, `js/proofs.js` | Round building, grading and hints. Pure functions with no DOM. |
| `js/ui-definitions.js`, `js/ui-proofs.js` | The two practice screens. |
| `js/progress.js` | Per-item right/wrong counts in `localStorage`. |
| `js/game.js` | Corn, combo, levels, streak and chores. Pure, with injected storage and clock. |
| `js/sprites.js` | Pixel-art sprites as text grids, rendered to SVG with theme colours. |
| `js/ui-farm.js` | Lemma, the HUD, toasts, and the home pen, chores and barnyard. |
| `js/content.js` | Loads and validates `data/*.json`. |
| `js/tex.js` | Turns `$…$` into KaTeX HTML. |
| `vendor/` | KaTeX 0.16.11, SortableJS 1.15.3 and the Silkscreen and IBM Plex Mono fonts (OFL), so the app works offline. |

## Licence

The code is under the [MIT licence](LICENSE), © Hunter Parsons. The bundled libraries and fonts keep their own licences: KaTeX and SortableJS are MIT, and Silkscreen and IBM Plex Mono are under the SIL Open Font License. Their licence files are in `vendor/`.
