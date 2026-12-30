# Lane: shipping

- `main` is the live website within minutes, so it is always playable. Proof: "Website" in `agents/README.md`.
- Agents hand in a PR and never merge; a manager checks and merges. Proof: `agents/_shared/RULES.md`, `tools/command-center/SYNC.md`.
- Run every `tests/*.jsc.js` after your last edit: each ends in ALL PASS. `jsc` is at `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc` on a Mac. Proof: header of `tests/security.jsc.js`.
- The `.mjs` tests need Node, which is not installed here. Not run means you write "not run". Proof: `agents/animator/LOG.md`.
- Raise `?v=` on the script tag of every file in `src/` you changed, or players keep the old one. Proof: `agents/version-keeper/PROMPT.md`.
- A new script tag reaches the installers and the demo by itself. Any other file the game loads must be added to `install.sh`, `install.ps1` and `tools/build_demo_artifact.py`. Proof: "Local install" in `docs/HOW-IT-WORKS.md`, 170341a.
- `src/start/flow.js` stays the first script in the page and `StartFlow.ready()` the last line. Proof: `tests/start-first.jsc.js`.
- Rebuild the demo after each release: `python3 -I tools/build_demo_artifact.py`. Proof: `docs/HOW-IT-WORKS.md`, "Agent team".
- A change a player notices gets one file in `contemporary/`; five make a version. Proof: `contemporary/README.md`.
- Changed players, serves or agents data: rebuild the database in the same PR. Proof: "Data" in `agents/_shared/RULES.md`, `data/build_db.py`.
- Several agents share the files: edit only your own folders, keep hooks in `index.html` small, and list the lines others must add. Proof: `agents/README.md`.
