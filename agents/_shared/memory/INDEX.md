# Shared memory: the lanes

What every agent learned the hard way, one file per lane. `docs/HOW-IT-WORKS.md` holds the numbers and the reasons. Lanes are lessons, not bans: Ryan lifted the old restrictions on Dec 29, 2026 (`CLAUDE.md`), so change what makes the game better and update the line.
Your own `LOG.md` says what you did; a lane says what is now true for everyone.

**Before you build:** read the lanes your work touches, and always `mistakes.md`.
**Before you call it done:** fill in [CROSS-CHECK.md](CROSS-CHECK.md), one answer per lane, all nine.

| Lane | Holds | Read it when you touch |
|---|---|---|
| [look.md](look.md) | pixel style, quiet background, ball, lines, kits | anything drawn on screen |
| [bodies-and-motion.md](bodies-and-motion.md) | bones, strokes, serves, walk, left-handers | a pose, a clip, a racket, the 3D body |
| [ball-and-rules.md](ball-and-rules.md) | flight, bounce, line calls, scoring, balance | a shot, a serve, a call, the computer's play |
| [controls-and-phone.md](controls-and-phone.md) | keys, gestures, small screens, feel | input, the HUD, a menu, movement speed |
| [speed-and-fallbacks.md](speed-and-fallbacks.md) | frame cost, caching, no WebGL, reduced motion | anything that runs every frame |
| [online-and-safety.md](online-and-safety.md) | two devices, cheating, page policy, saved data | a message, storage, a server, random numbers in play |
| [film-and-data.md](film-and-data.md) | labels, sources, generated files | a number, a player fact, a clip |
| [mistakes.md](mistakes.md) | what went wrong before and how it showed | every change |
| [shipping.md](shipping.md) | tests, cache keys, installers, demo, release | anything that goes to `main` |

**Approved features:** [approved-features.json](approved-features.json) lists what the user approved in his own words and the skill that builds it
again; the `approved-feature` skill (`.claude/skills/approved-feature/SKILL.md`) writes it. Look there before you design something of the same kind.

## Adding a line
One line: the fact or check, then `Proof:` a file, test, log or commit you opened. No proof yet: keep it in your own log.
Numbers stay in the code or `docs/HOW-IT-WORKS.md`; name the constant. A fact lives in one lane. When the code changes, change or delete the line.
At 15 lines in a lane, merge two before you add one. Then run `python3 -I tools/memory/check.py`.
