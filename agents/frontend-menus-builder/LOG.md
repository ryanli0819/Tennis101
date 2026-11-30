# Front-end Menus Builder · log

Owner: `frontend-menus-builder` (World & Front-end, WF). Newest entry first.
(This file is new on main. Earlier entries are on held branches: `agent/frontend-menus-builder` @ 0dd26bd (004) and `agent/frontend-menus-builder-007` @ 700f26a (007). They are not imported here.)

## 2026-11-29 · HQ-20261118-002 follow-up · scoreboard readable during a rally
Base: origin/main 7d73783 (#59 merged). Kyle: at `.live` opacity 0.34 the strip was hard to read over the crowd.

**Done**
- `.scorebug.live` no longer fades the strip. Text stays at full opacity; the backing darkens from `rgb(14 23 41 / .86)` to `rgb(10 17 32 / .94)`. The transition is now on `background-color` (.35 s) and is still `none` with `prefers-reduced-motion`.
- Why not keep a see-through strip: it never covers play. #59's overlap check measured 0 px² board vs near player, far player and ball at every size and state (closest: the serve toss at 667×375, 3.6 px below the strip).
- Strip size (12 px + 1 px rule), font sizes (10 / 12 px) and `pointer-events: none` are unchanged. CLAUDE.md's scoreboard rule now describes the darker backing.
- **r2 (manager review):** rebased onto 75dc4f5, keeping Kyle's CHANGELOG line unchanged with mine above it. The idle (between points) backing goes from .86 to `.92`: over a pure-white crowd pixel the 10 px `--muted` text was 4.28:1 at .86 and is 5.22:1 at .92. Corrected r1's white-pixel figure for the live backing: it is 5.93:1, not 5.54. The 5.54 came from compositing the idle colour (14 23 41) at .94 instead of the live colour (10 17 32).
- Contrast was measured on real rally screenshots, against the worst background pixel inside each text run. At 7d73783 the worst run was 1.0–1.7:1 (FAIL at every size). At this branch it is 6.34–6.86:1 at 8 sizes × DPR 1 and 2 (PASS).

## 2026-11-18 · HQ-20261118-002.WF · HUD cleanup for phones
Base: origin/main 7808d2c. Built on 2e7ac5b, then rebased after #56 (true-size ball) and #57 (GP touch gestures) merged.

**Done**
- **Scoreboard.** It's now one thin row across the top: 12 px + 1 px rule = 13 px, at `top: env(safe-area-inset-top)`, `pointer-events: none`, not selectable.
  - It shows the same items as the old bottom-left board.
  - At ≤ 480 px it uses short words (TB 7, BO3) and drops country codes and "TO SERVE"; the serve dot and aria-label still carry them.
  - `fitScore()` drops words in steps when the row is still too wide. Score cells never shrink.
  - `.live` 0.34 and reduced motion are kept.
- **Play bar removed** from the DOM (Pause, Slide, Split step, Slice, Point ×2, Undo, New match). Every JS reference was deleted or null-guarded (evidence NULL-SAFE.md). The keys Esc, Space, Shift, E, 1, 2 and Z are unchanged and tested by game-state effect.
- **Two-finger tap = pause** on touch, in `src/hud/pause-tap.js`.
  - It uses capture-phase listeners on `#court`; index.html's pointer handlers (GP's) are untouched.
  - The second finger ends the stick. There is a 10 px dead zone for the first 250 ms of a stick finger. Serve aim is restored. It tells GP's recognizer to forget the first finger.
  - Node test: `src/hud/pause-tap.test.mjs` (10/10).
- **Touch hygiene.** `user-select`/`-webkit-touch-callout: none` on the court and HUD; toast and cam-tag take no taps. Keyboard-only hints (cam-tag "V", GET SET key hints) are hidden on coarse pointers. The "STAMINA" label is removed. There is no `<img>` during play.
- **CLAUDE.md** "Scoreboard layout" and "Controls" were rewritten. The touch mapping was read from the merged code: double-tap = split step, flick down = slide, flick sideways = slice, two-finger tap = pause.
- **Tests, all MEASURED:**
  - Overlap is 0 px for the board vs both players and the ball at 7 sizes × GET SET / serve-cam / serve-far / rally, pageErrors []. The closest is the serve toss at 667×375: 3.6 px gap, per-frame check.
  - Keys 12/12.
  - Touch 16/16, and GP's harness 17/17 ×2 (its 3 button cases are skipped; those buttons are gone).
  - Every *.test.mjs matches the 7808d2c baseline (serve-motion 5/2 as before).
- **How to play** (HQ-20261118-004 hook) is not on this branch. It is commit 7c86bfc on `agent/frontend-menus-builder-20261118-004-howto` (on top of this branch's 27272ab) and goes with the 004 PR, so 002 loads no `rules.js` (review r1, fix 2).
- **r2 correction (review r1, item 7):** before this change (7808d2c) the near player overlapped the old board in 26 of 28 cells, up to 13983 px² (1280×800 serve-far), and the ball in 12 of 28, up to 694 px² (375×667 rally). The r1 hand-in's "3838" was only the 375×667 maximum, and "2038" came from a pre-#56 run that can't be sourced. Source: hand-in evidence/overlap/overlap-before.md.

**Decisions**
- The pause gesture lives in its own file, not in index.html's pointer handlers, so it never conflicts with GP's code.
- Camera code is not touched. The serve-cam inset frame starts at y = 13, so the strip is exactly 13 px.

**Open problems**
- Real devices (iOS Safari / Android Chrome) are not tested; only headless Chrome touch emulation was used.
- The strip can sit under a notch only if `env(safe-area-inset-top)` is wrong. The canvas inset doesn't follow the safe area (camera-owned).
- `agents/guide-writer/PROMPT.md:10` asks for a "?" button on the match screen, which conflicts with Ryan's no-buttons rule; left to its owner (not edited here).

Next step: manager review → HANDIN → Kyle merges.
