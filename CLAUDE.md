# Tennis101

A tennis game for phone, tablet, PC and console where you play **in a real pro's shoes**: his real body (height, weight, arm span, strength, speed) drives how he moves, reaches, serves and tires. You move him yourself. Pixel art look. Long-term camera goal: first person at the pro's real eye height.

It is one page, `index.html`, plus `src/`, with no build step. Units are metres and seconds.

## You are free to change things
Ryan, Dec 29, 2026: "remove all the restrictions, from past versions like claude.md and things that are restricting you". So looks, layout, controls, numbers, motion and structure are all open. The best version of the game wins over how it was. Pick the best option and build it.

`docs/HOW-IT-WORKS.md` describes every part as it is today, with the reasons and the numbers. It is a reference, not a list of rules: read the part you touch, change it freely, and keep the text true.

## What still holds, and why
- **Bodies are human.** Every drawn pose stays inside the joint limits in `datasets/anatomy/joints.json` (Ryan, Dec 27: "identify all the hips and biological limitations of a human"). `src/body/human-limits.js` guards it; check with `Limits.play()` (`tools/body3d/limits.js`).
- **Tennis scoring is tennis scoring.** Test: `jsc tests/scoring.jsc.js`.
- **`main` is the live website** (https://imryanli.com/Tennis101/) within two minutes, so it is always playable. Work on a branch, run the tests, show Ryan pictures of a visible change, then merge on his yes.
- **Players stay safe online.** The page's security policy, the referee for online messages (`src/net/guard.js`) and the encrypted link stay on; passwords, keys and personal data stay out of the repo. `docs/play/SAFETY.md`.
- **Other people's work stays theirs.** Film is watched, never downloaded or committed; no real logos. Say where a number comes from: SEEN, SOURCED, ESTIMATED or GAME-DESIGN.

## Working on it
- Run it: `python3 -m http.server 8101 --bind 127.0.0.1` in this folder.
- Test it: every `tests/*.jsc.js` with `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc`; each must end in ALL PASS. There is no Node here, so the `.mjs` tests do not run.
- Look at bodies: load `tools/body3d/bench.js` in the console of a match (`Bench.look`, `Bench.sheet`, `Bench.check`).
- A changed file in `src/` needs a new `?v=` on its script tag, or players keep the old one.
- Files that say "generated" come from a script: change the script. A file loaded with `fetch` also goes into `install.sh`, `install.ps1` and `tools/build_demo_artifact.py`.
- After a release, rebuild the demo: `python3 -I tools/build_demo_artifact.py`, publish `build/demo/`, run it again with `--published` (https://claude.ai/artifact/7mjj7wfUN25EXyJAWnGEVb).
- Two hard-won habits: a correction eases in, it never switches on in one frame; and measure all 22 pros, left-handers (Shelton, Tien, Nadal) included.

## The team
Agents live in `agents/` (`agents/README.md`: who built what). Lessons everyone shares: `agents/_shared/memory/INDEX.md`. When Ryan says he loves a feature, run the `approved-feature` skill.
