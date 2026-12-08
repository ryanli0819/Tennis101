# Controls Designer · log

The Controls Designer writes here at the end of every run: what is done, open problems, and the exact next step.

## 2026-12-08 · HQ-20261207-002.GP.1 r4 · controls overhaul: split-step bonus, receiver reaction hold, Reflexes on serve returns, E-only slice serve
Task: HQ-20261207-002.GP.1
briefSeen: GP v1 (agents/supervisors.json, gameplay briefVersion 1)

Why: Ryan's order HQ-20261207-002 (controls overhaul). Kyle's rulings: split +5 uncapped on the first push-off; RECEIVER_REACT_S stays 0.18 s; AI serve returns start at hold end + max(0, read − reactionCut) with no 0.03 floor; C is removed and only E picks the slice serve (keyboard).

Done (one squashed commit on `agent/controls-designer-20261207-002-r4`, on the body-scale base 123f1fb8 = d59648c + PM's final patch; not pushed):
- `src/skills/split-step.js` (GP.2, Skills & Progression Coach) and `src/serve/control/receiver-hold.js` (GP.3, Serve Controller), both reviewed, wired into index.html: first-step accel bonus after a well-timed split (+5 Agility points on the first push-off, uncapped), receiver cannot translate for 0.18 s after serve contact (both seats, online too; slide and dash are gated, the split hop is not).
- AI serve return: `ai.at = ReceiverHold.earliest(...) + Math.max(0, read − BODY[o].reactionCut)`; rally shots unchanged (`clock + max(0.03, read − cut)`). reactionCut = 0.006 × (Reflexes − 10) is the existing `src/skills/skills.js:60` (n = points above BASE 10, :46); Reflexes now moves serve returns (before, the 0.18 s hold always won).
- C removed from `SERVE_KEYS`; all 5 player-visible C mentions now say F · E · R (tooltip "Keys F · E · R."); a test fails if "F · C · R" or "C (slice)" reappears anywhere in index.html or src/. Touch sideways flick and the mouse racket menu still pick the slice serve (Kyle: "only E" is keyboard-only).
- r4 fix (GP manager review of r3): `startRally` resets `p.landT = -9` and `p.gradedFor = -1` for both seats (the split state `SS[i]` was already reset there). The rally clock restarts at 0 every point, so a landing from point 1 was re-graded against every later serve contact: a free PERFECT / GOOD SPLIT, the ×1.8 / ×1.45 boost and (with GP.2) the +5 push-off. This was already on main; GP.2 made it worse. New test: one real split, then points with no Shift give no callout, no armed split, no boost, base accel.
- Tests: `tests/game-page-rig.mjs` (whole page in a node vm) + `tests/controls-overhaul.test.mjs` (19) + the GP.2/GP.3 module tests. Plain `node --test`: main at 123f1fb8 275 / 267 pass / 7 fail / 1 todo; this change 321 / 313 / 7 / 1; the same 7 failing names (none in controls).
- p95 (measured by the GP manager, 6 gated ABBA passes, 123f1fb8 vs r3): pooled 13.4 ms vs 14.2 ms, Δ +0.8 ms (within the +1 ms gate); per-pass Δ ranged −3.7 to +5.1, so noise-level.
- CLAUDE.md controls bullets and CHANGELOG updated; `docs/controls/receiver-reaction-hold.md` added.

Decisions: no `CONTROL_SCHEMES` or gamepad code exists on main, so none was added (named gap). No movement-physics constant changed.

Open problems:
- Gallery test "no per-frame allocation … no GC event over 300k pose() calls" fails sometimes in the full suite (CPU-load sensitive; also fails on main under load). Not changed here.
- Gamepad: not supported. On-screen touch UI is not scheme-gated (the stick shows on mouse drags too; coarse-pointer only switches sticky-note text).
- Touch is checked headless only (touch emulation), not on a real phone. The visible-desktop video (1280×800, 30 fps) was recorded with scripted keys (real xdotool keys timed from read-only game state), so it shows the controls respond, not that a human can hit those timings.

Next step: Gameplay & Physics Manager reviews r4; then Kyle, then Ryan; only then push `agent/controls-designer-20261207-002-r4` and open the one PR. A later task builds `CONTROL_SCHEMES` / `getMoveInput()` / `setScheme()` with scheme-gated UI and a gamepad.

## 2026-11-18 · HQ-20261118-002.GP.1 · touch gestures for Slide, Split step and Slice
briefSeen: 1 (Gameplay & Physics)

Why: Ryan ordered no on-screen buttons during play and no selectable text on phones. Front-end Menus Builder (HQ-20261118-002) removes the HUD buttons; Slide, Split step and Slice buttons were the only phone route to those moves.

Done (branch `agent/controls-designer-hq-20261118-002`, off origin/main 2e7ac5b; not pushed):
- `src/controls/gestures.js` (new, pure, no DOM): `TouchGestures.create()` classifies touch pointers.
  double-tap → split step · short flick DOWN → slide · short flick SIDEWAYS → slice (toggle armed).
  Flick UP (toward the opponent, reserved for shot aiming), two-finger tap (pause, WF), long press, diagonals, slow drags: nothing.
  A finger that landed within 300 ms of another finger while both were down, or any 3rd finger, never counts.
- `index.html`: loads it; pointer handlers feed it (touch only, never the serve-aim finger, never while aiming);
  a 2nd finger no longer steals or ends the move stick; gestures call `splitStep(0)`, `slide(0)`, `toggleSlice()` after the stick lets go.
- New shared hook `setSliceArmed(on)` (+ `toggleSlice()`): the Slice button and hitBall's one-shot disarm use it; it updates
  `#sliceBtn` only if that button exists. E held is unchanged (separate from "armed").
- Armed cue: the reach ring turns a steady brighter white, 2 px (no text, no animation, so reduced-motion is fine).
- Tests: `src/controls/gestures.test.mjs` (8/8). Headless touch test (CDP Input.dispatchTouchEvent) in
  HQ work dir `work/HQ-20261118-002.GP.1/controls-designer/evidence/touch-gestures.headless.mjs`: 20/20 at 400×800 and 20/20 at 667×375, pageErrors [].
- Full node suite: before 37 tests / 35 pass / 2 fail; after 45 / 43 / 2 (the same 2 serve-motion failures, pre-existing on main).

Open problems:
- The near player (and so the slice cue) is under the HUD buttons/scoreboard at the baseline on phones until WF's button removal lands.
- In first person (`pov`) the reach ring is not drawn, so the armed cue is not visible there (serve cam only, where slice is irrelevant).
- A quick (<250 ms, ≥40 px) downward or sideways jab of the stick finger is read as a flick; holds and normal drags are not.
- No real-device check (iOS Safari / Android Chrome); only headless Chrome touch emulation.
- `CONTROL_SCHEMES` (agents/README.md line 51) still does not exist on main; gestures should be listed there when it is built.

Next step: after Gameplay & Physics Manager REVIEW-PASS, push and open a sibling PR to main (merges before WF's button removal);
then add the gesture bindings to `src/controls/schemes.js` / CONTROL_SCHEMES and the Guide.
