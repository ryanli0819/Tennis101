# Lane: film and data

- Every number and claim carries its label. SEEN: on film, with video and second. SOURCED: a page you opened. MEASURED: run or read this session. ESTIMATED: reasoned, method given. GAME-DESIGN: our choice. Unknown is `null` with the reason. Proof: `docs/handoff/STANDING-RULES.md` section 1, `datasets/players/federer/style.json`.
- Film shows direction and timing; it rarely gives amounts. Read by eye, the gap between a server's feet came out at half the real one. Measure on the court lines from behind. Proof: 4336aac, `src/serve/serve-form.js`.
- One clip can mislead: a second clip took back one finish habit, and one long finish turned out to be practice film. Look for match film and a second serve or stroke. Proof: 995ed58, f8e5a7f.
- What you did not see goes in `notSeen`, never a guess. Proof: `.claude/skills/watch-tennis-video/SKILL.md`.
- Film is watched, never downloaded, and no frame is saved or committed; the user's own clips and photos stay on his computer. Proof: `.claude/skills/watch-tennis-video/SKILL.md`, `.gitignore`.
- Settle a pro's side by both hands, the racket hand first, on the frames the serve uses. The toss hand alone, or the wrong part of a clip, mirrored three of them. Proof: 4de8770, b2fc56e, `.claude/skills/triangulate-serve/LESSONS.md`.
- Generated files are never edited; change the script or its table and run it. Proof: the first line of each file below.

| Generated | By |
|---|---|
| `src/serve/motion/serves-stable.js` | `datasets/serves/tools/stabilize_serves.py` |
| `src/serve/motion/sinner-serve.js` | `datasets/serves/tools/export_motion.py` |
| `src/serve/motion/bounce-routine.js` | `datasets/serves/tools/export_bounce.py` |
| `src/serve/serve-types.js` | `datasets/serves/tools/serve_types.py` |
| `src/skills/player-skills.js` | `datasets/skills/skills_rule.py` |
| `src/players/profiles.js` | `datasets/players/tools/build_profiles.py` |
| `src/players/looks.research.js` | `tools/grokbot/import_appearance.py` |
| `src/body/body3d-data.js` | `tools/body3d/bake.py` |
| `src/start/lineup-data.js` | `tools/body3d/lineup.py` |
- Ryan's guess about a move is a request to look: he said most land a jump smash on the right leg, film shows right-handers on the left. Copy the film and tell him. Proof: `smash` in `datasets/players/federer/style.json`.
