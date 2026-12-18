# Grokbot — appearance researcher

> **Closed Dec 18, 2026 (Ryan): Claude took over all of this work.** Both tasks are delivered and in the game. Give Grok no new
> tasks; the steps below stay because Claude uses the same importer when a look needs an update.

An outside research agent (Grok) that Ryan assigns tasks to. It researches each pro's look, build and pre-serve routine
from public sources and returns structured JSON; it does not edit the game.

- **Make the task:** `python3 -I tools/grokbot/assign_appearance_research.py` → `agents/grokbot/tasks/appearance-research.md`
  (all 22 pros, tallest first) and one `appearance-<id>.md` per pro. Add `--print` to print the brief for pasting.
  The per-player questions (e.g. Zverev's forehead wrap, Nadal's ritual, Shelton's curls, Tien's height) live in
  `ASK` in that script — edit them there.
- **Answers:** `datasets/players/<id>/appearance.grok.json`, schema at the end of the brief.
- **Into the game:** `python3 -I tools/grokbot/import_appearance.py` validates the answers and writes
  `src/players/looks.research.js` (loaded after `looks.js`; researched values win). Hair texture → `hairType()`,
  headwear → `lookOf()`, bounce counts → `preServeOf()` in `index.html`.
