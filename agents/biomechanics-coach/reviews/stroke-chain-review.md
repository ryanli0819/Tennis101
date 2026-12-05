# Stroke chain review (Biomechanics Coach, Dec 5, 2026)

Ryan's ask: "reassure everything and double check everything, so that none of the body parts are just twisting out of place."

What I reviewed: `src/body/stroke-chain.js` (all 8 kinds: `fh`, `bh2`, `bh1`, `slice`, `fhSlice`, `smash`, `fhLob`, `bhLob`).

How:
- Run in the built-in browser on `src/body/test/stroke-chain.test.html` (localhost:8101).
- Every kind sampled with `StrokeChain.sample` + `StrokeChain.pose` every 1/120 s from −1.1 s to +1.0 s.
- Bodies 1.70, 1.85 and 1.98 m. Contact at 0.5, 1.0 and 1.5 m (smash at 2.3 m).
- Timing compared at 1.85 m and a 1.0 m ball, every 1/240 s.

Result: the glitch test is **ALL PASS** before and after my edits (234 runs, 118,170 poses).

## Labels

- **MEASURED (model)**: computed from the stroke chain in the browser, in this review.
- **SOURCED**: from `datasets/anatomy/joints.json` or `datasets/anatomy/movements/*` / `STROKES-REPORT.md` (film, MEASURED there).
- **ESTIMATED**: my own check threshold, with the reason given.

## Extra checks I added (not in the test)

| Check | How | Threshold | Label |
|---|---|---|---|
| Arm inside the chest | Upper arm (from 35 % of its length) and forearm sampled against an elliptic chest from pelvis to shoulders: half-width 0.09 H, half-depth 0.06 H. Score = how deep (0 = surface, 1 = spine). | > 0.3 = through the body. ≤ 0.3 = lying on the chest (an arm is ~4 cm thick). | ESTIMATED (no chest depth in Winter's table) |
| Racket near the legs | Racket shaft and head (0.12–0.685 m) vs thigh and shank lines | < 0.07 m = touching | ESTIMATED (leg radius ~0.05–0.07 m) |
| Racket near the free arm | Same, vs the free upper arm and forearm, when the free hand is not on the racket | < 0.07 m | ESTIMATED |
| Hip rotation per leg | Pelvis yaw − foot yaw | ±45° | SOURCED (joints.json hip IR/ER) |
| Hip flexion / abduction | Thigh in the pelvis frame | flex −17…130°, abd −20…40° | SOURCED (joints.json) |
| Knee over the foot | Horizontal angle between the knee's bend and the foot | > 30° = twisted knee | ESTIMATED |
| Chest vs hip clamp | Frames where the keys ask for more than 30° and the solver clips them (a hard corner in the motion) | 0 frames | SOURCED limit (joints.json thorax axial ±30°) |
| Kinetic-chain order | Peak forward angular speed of pelvis yaw, then thorax yaw, then hand and racket-head speed | pelvis → chest → arm → racket, racket fastest at contact | principle in the file's header (order SOURCED there; gaps ESTIMATED) |

## Whole body, all kinds (after the edits)

| What | Worst value | Limit | OK? | Label |
|---|---|---|---|---|
| Bone lengths | exact (test) | 1e-6 m | OK | MEASURED (model) |
| Knee flexion | 69.5° (slice, 1.70 m, 0.5 m ball) | 137° | OK | MEASURED / SOURCED |
| Elbow flexion | 145.0° (free arm, BH2/BH1 turn, 1.98 m) | 145° | OK, but at the limit | MEASURED / SOURCED |
| Chest vs hips | 28.5° (FH) | 30° | OK. Before: 31.2° asked, clipped in 495 (FH) and 972 (BH1) of 4,545 frames. Now 0. | MEASURED / SOURCED |
| Pelvis vs feet | never clipped | 45° | OK | MEASURED |
| Hip rotation per leg | 43.0° (BH2 turn). Smash was 45.2°, now 42.7°. | 45° | OK | MEASURED / SOURCED |
| Hip flexion | 46° | 130° | OK | MEASURED / SOURCED |
| Hip abduction / adduction | +31° / −19.8° (smash, +0.33 s) | +40 / −20° | OK; the smash adduction is at the limit | MEASURED / SOURCED |
| Knee over the foot | ≤ 17° | 30° | OK | MEASURED / ESTIMATED |
| Left-hander | exact mirror of the joints, by construction (`pose`, hs < 0) | — | OK | code |

## Forehand (`fh`)

| Moment | What I checked | Result | Numbers |
|---|---|---|---|
| Unit turn | Chest turned, done in the film window | OK | 95 % turned at −0.47 s, most at −0.40 s (MEASURED). Film −0.52…−0.27 s (SOURCED). |
| Unit turn | Chest vs hips | FIXED | Keys asked 30°, and the spline overshot to 31.2°, so the solver clipped it (a corner). Hips turned 3° more at −0.45 and −0.22. Now 28.5° max, 0 clipped frames. |
| −0.2 s | Free arm points at the ball, extended across | FIXED | The elbow was bent 91°, now 45° (hand reaches out toward the ball). Film: "fully extended across" at −0.22…−0.17 s (SOURCED). |
| Racket drop | Lowest racket head | OK | −0.096 s (MEASURED). Film −0.12…−0.08, mean −0.10 (SOURCED). |
| Contact | Racket in front, arm long, not locked | OK | Hand 0.42 m ahead of the pelvis, elbow 32° (MEASURED). |
| Contact | Chest square before contact (film order: "trunk squares to the net → contact") | FIXED | Chest square was +0.004 s, now −0.004 s. |
| Contact → +0.1 | Pronation: the face turns over | OK (direction) | Face normal (−0.42, 0.90, −0.11) → (−0.66, 0.74, −0.09) at +0.045 s → over the ball by +0.1 s (MEASURED). The model has no forearm-roll joint, so the degrees can't be read. |
| Contact → +0.27 | Free forearm vs chest | FIXED | It cut 0.54 deep into the ribs from +0.02 to +0.27 s. Now 0. Free hand stays in front of the turning chest. Its elbow lifts beside the body: 1.30 m at +0.08 s, shoulder 1.42 m (was 1.07 m). Film: "elbow lifting beside the body, bent upward at +0.08" (SOURCED). |
| Finish | Hand over the far shoulder | OK | +0.137 s (was +0.129) (MEASURED). Film +0.08…+0.15 s (SOURCED). |
| Chain order | Peaks: pelvis → chest → racket | FIXED (partly) | Before: pelvis −0.096, chest **+0.021**, racket head **+0.133** (the finish swing, 24 m/s, was faster than contact). Now: pelvis −0.096, chest −0.033, racket head −0.025 s (22.3 m/s). |
| Follow-through | Hand speed | PROBLEM (left) | The hand still peaks after contact: 14.4 m/s at +0.146 s (was 19.5 at +0.133), and then it stops in ~25 ms. Likely the hand meeting the 0.40 m keep-out sphere in `pose`. Solver, not keys. |
| Stance | Open / semi-open | OK | Feet x −0.30 / +0.33, back foot 0.10 m behind (MEASURED). Film: open or semi-open in 6 of 6 (SOURCED). |
| Feet | Front foot flat while it turns | NOTE | Left foot yaw goes +20° → −12° with the heel down (a flat-foot twist of 32°). The back foot pivots on its toe (heel 1), which is right. |
| Low ball (0.5 m) | Hand reach at the racket drop | PROBLEM (left) | Hand target 0.30 m below contact = 0.20 m off the ground. Out of reach by up to 0.56 m (1.98 m body). Arm locked at 5°. |

## Two-handed backhand (`bh2`) and its lob (`bhLob`)

| Moment | What I checked | Result | Numbers |
|---|---|---|---|
| Unit turn | Done in the film window | OK | 95 % turned at −0.64 s (MEASURED). Film −0.70…−0.59 s (SOURCED). |
| Unit turn | Chest vs hips | FIXED | Same clip as the forehand (30.3° asked). Hips 3° / 2° more at −0.62 / −0.20. Now 28.2°, 0 clipped. Hip rotation per leg is now 43° (limit 45°). |
| Unit turn → contact | Racket arm vs chest | FIXED (Claude, Dec 5) | Was: the right elbow sat on the spine line (depth 0.97) from −0.81 to 0.0 s, in 655 of 2,277 frames (`pR` y = −0.5). Now the BH2 poles point forward-down and the solver keeps the arms out of the chest (fix list 1). The test's arm-in-chest check (> 0.3 fails) passes for every body, hand and height. |
| Turn | Two hands on the handle | OK, small gap | The free hand is up to 0.07 m off the handle (1.85 m), 0.077 m (1.98 m, low ball, at −0.71 s). |
| Racket drop | Lowest racket head | OK | −0.083 s (MEASURED). Film −0.10…−0.08 s (SOURCED). |
| Front foot step | Step in | NOTE | Film: the front foot steps in at −0.21 s (Alcaraz, SOURCED). Model: the feet are already set by −0.62 s. The step comes ~0.4 s early. |
| Contact | Chest square | OK | +0.017 s (MEASURED). Film +0.04 s (SOURCED, ±0.03 s). |
| Chain order | Peaks | NOTE | Pelvis −0.083 s, chest 0.000 s, racket head −0.021 s. The chest peaks just after the racket head. Film says the trunk is still turning at contact, so I left it. |
| Finish | Over the right shoulder, both hands on | OK | +0.117 s (MEASURED). Film +0.09…+0.16 s (SOURCED). Hands 0.08–0.09 m apart through the finish. |
| Low ball (0.5 m) | Racket vs legs, reach | PROBLEM (left) | The racket passes 0.06 m from the leg (bhLob 0.039 m) at −0.07 s. Reach short by up to 0.74 m. |

## One-handed backhand (`bh1`)

| Moment | What I checked | Result | Numbers |
|---|---|---|---|
| Turn | Racket arm vs chest | FIXED | The right elbow sat on the spine (depth 0.97) from −0.73 to −0.04 s. The elbow poles now point forward-down (`pR` (−0.2, 0.5, −0.85)). Now 0.09 max (arm lying on the chest). |
| Turn | Chest vs hips | FIXED | 30.9° asked → clipped in 972 frames. Hips 3° more at −0.60 and −0.15. Now 27.6°, 0 clipped. |
| Turn held | Held to −0.15 s | OK | Chest −94° at −0.15 s (key). Film: held to −0.15 s (SOURCED). |
| Racket drop | Lowest racket head | OK | −0.054 s (MEASURED). Film −0.07 s (SOURCED, ±0.03 s). |
| Free hand release | Lets go of the throat | FIXED | The hands were 0.86 m apart at contact: the free arm had already flown back. Now half on the throat at −0.07 s, apart 0.17 m at −0.05 s and 0.59 m at contact. Film: release ≈ −0.05 s (SOURCED, ESTIMATED there). |
| Arms apart | Fly apart at +0.06 s, held ~0.5 s | OK | 1.17 m at +0.06 s, 1.28–1.33 m to +0.5 s (MEASURED). Film +0.06 s, held to +0.48 s (SOURCED). |
| Body | Stays sideways | OK | The chest never squares before +0.95 s (MEASURED). Film: "the chest stays sideways" (SOURCED). |
| Racket vs free arm | Clearance | Better | 0.092 → 0.191 m. |
| Low ball (0.5 m) | Racket vs legs | **PROBLEM (left)** | The racket passes **0.006 m** from the leg (1.98 m body, −0.06 s): through the shin. Reach short by up to 0.63 m. |

## Slice (`slice`) and forehand slice (`fhSlice`)

| Moment | What I checked | Result | Numbers |
|---|---|---|---|
| Takeback (−0.9…−0.7 s) | Racket forearm vs chest | FIXED | The path from ready to the 11 o'clock takeback went through the chest (depth 0.48). I added the BH1 "racket out in front" key at −0.85 s. Now 0. |
| Turn | Racket arm vs chest | FIXED | Poles at −0.55 / −0.25 s now point forward. Worst now 0.03. |
| Clock path | 11 → 8 → across | OK | Start `clk(11)`, contact `clk(8)`, finish across the body. Film: 11 → 8 / 7.5 → across, 5 low or 3.5 high (SOURCED). |
| Contact | Body low, knees | OK | Knee flexion up to 69.5°, pelvis drop 0.085 H (MEASURED). Film (repo 2-D, Alcaraz): knee interior 105–116° = 64–75° flexion, hip drop 0.08–0.10 H (SOURCED). |
| Contact | Free arm going back | OK | Free hand (−0.45, −0.36, 1.15) (MEASURED). Film: "extending straight back" (SOURCED). |
| Recovery (+0.7 s) | Free forearm vs back | FIXED | The free hand came back to the throat through the back (depth 0.46). Added a recovery key at +0.74 s: the hand comes round the outside of the left hip. Now 0. |
| `fhSlice`, whole stroke | Elbows | **FIXED (bad bug)** | `mirrorKey` mirrored the elbow poles but not the arms. Both elbows pointed into the chest in every frame, ready included (depth 0.99). Poles now keep their own outer side. Now 0. |
| `fhSlice` | Free hand | FIXED | The mirrored free hand went across the back to the right side. It now stays in front of the chest on its own side (−0.10, 0.42, 1.22) when it is off the racket. GAME-DESIGN: no film of a forehand slice (report gap). |
| Timing | — | not checkable | Film slice times are order only (slow motion, factor unknown) (SOURCED). |

## Smash (`smash`)

| Moment | What I checked | Result | Numbers |
|---|---|---|---|
| Preparation | Free arm up at the ball | OK | Free hand 2.02 m, elbow 33° at −0.2 s (1.85 m) (MEASURED). |
| Drop | Racket behind the back | OK | Elbow 110° (held by the 0.40 m keep-out), racket head 1.33 m at −0.13 s. |
| Contact | Full reach above the head | FIXED (partly) | Elbow was 33°, now 22°. Hand 2.16 m, shoulder 1.49 m (1.85 m body). The solver's soft reach keeps ~15–20° of bend, so it can't get straighter. |
| Contact | Hip rotation | FIXED | 45.2° → 42.7° (back-foot yaw 60° → 57°). |
| Chain order | Racket head peak | NOTE | Racket head peaks at −0.071 s (39 m/s), before contact. Pelvis −0.033 s, chest −0.021 s. |
| Timing | — | not checkable | GAME-DESIGN; no smash film in the report. |

## Lobs (`fhLob`, `bhLob`)

- They are built from FH / BH2 by `lobOf`, so they get the drive fixes and problems.
- Face open at contact: fhLob face normal (−0.08, 0.52, 0.85) (MEASURED). OK.
- `bhLob` had the BH2 racket-arm-in-chest problem (depth 0.97). Fixed with BH2 (fix list 1); it passes the arm-in-chest check.

## Wrist (not a joint in the model)

- The racket direction `u` is set by the keys. There is no wrist joint and no forearm roll, so wrist limits are not enforced.
- A rough estimate (palm assumed parallel to the strings) shows wrist extension or flexion of 75–89° in a few frames (FH lob −0.03 s, fhSlice +0.2 s, BH2 +0.09 s). Limits: extension 70°, flexion 80° (SOURCED, joints.json).
- ESTIMATED only. The palm model is crude. Worth a real wrist check in the solver (fix list 6).

## Edits I made (key tables in `src/body/stroke-chain.js` only)

Test after all edits: **ALL PASS**, 234 runs, 118,170 poses. A backup of the original file is in the session scratchpad, not in the repo.

1. **FH** −0.45: `pY` 55 → 58. −0.22: `pY` 46 → 49. Stops the chest-vs-hip clip.
2. **FH** −0.22: `free` (0.62, 0.28, 1.30) → (0.75, 0.45, 1.32). Free arm reaches out toward the ball.
3. **FH** −0.04: `tY` 26 → 20. Contact: `tY` 0 → −4. The chest peaks before contact and squares just before it.
4. **FH** free arm after contact: `free` at +0.045 / +0.095 / finish / +0.32 → (−0.15, 0.30, 1.24) / (−0.30, 0.25, 1.28) / (−0.38, 0.18, 1.32) / (−0.25, 0.28, 1.24). `pF` (−0.8, −0.3, 0.1) at contact and (−0.8, −0.3, 0.3) after, so the elbow lifts out to the side.
5. **FH** finish key moved from +0.15 to +0.17 s. The hand still passes over the far shoulder at +0.137 s.
6. **BH2** −0.62: `pY` −65 → −68. −0.20: `pY` −56 → −58.
7. **BH1** −0.60 and −0.15: `pY` −70 → −73 and −64 → −67. `pR` (−0.2, −0.4, −0.9) → (−0.2, 0.5, −0.85).
8. **BH1** −0.07: `pR` (−0.3, −0.3, −0.9) → (−0.3, 0.3, −0.9), `thr` 0 → 0.5. Contact: `free` (−0.50, −0.35, 1.12) → (−0.36, −0.08, 1.12).
9. **Slice**: new key at −0.85 (BH1's "racket out in front" key). `pR` at −0.55 / −0.25 → (−0.2, 0.5, −0.85) / (−0.3, 0.4, −0.85). New recovery key at +0.74 (free hand round the outside of the hip).
10. **Forehand slice**: `mirrorKey` keeps each elbow pole on its own outer side (`pR.x` ≥ 0, `pF.x` ≤ 0). The free hand is mirrored only while it holds the throat; otherwise it is `FH_SLICE_FREE` (−0.10, 0.42, 1.22). This is the key-building helper for the forehand-slice table, not the solver.
11. **Smash** contact: hand z 2.16 → 2.22, back-foot yaw 60 → 57.

Tried and reverted: BH2 forward elbow poles. Every version tried (pole y +0.2…+0.5, hands moved forward) fixed most of the chest problem (0.97 → 0.24). But the blend tests `fh→bh2` and `bh2→fh` (−0.6 / −0.45 s) failed, with elbow jumps of 23–98 m/s. The forehand's side elbow and the backhand's front elbow are nearly opposite, and the elbow-angle blend in `bendOf` picks a side and flips. Listed as fix 1.

## Fix list (by priority)

1. ~~**BH2 / bhLob: racket elbow inside the chest during the turn**~~ **DONE (Claude, Dec 5).** Four changes in `src/body/stroke-chain.js`:
   - BH2 `pR` now points forward-down, as in BH1: (−0.2, 0.5, −0.85) at −0.62 / −0.20, (−0.2, 0.4, −0.9) at −0.09, (−0.1, 0.3, −0.95) at −0.035.
   - `mix`: in a change of mind, the hands turn round a vertical axis through the chest along the arc that never passes behind the back. The racket direction turns with the hand. Before, a FH↔BH2 blend took the short way behind the spine, which dragged the two-handed free arm through the chest (depth 0.9+) and flipped its elbow (60–77 m/s).
   - `pose`:
     - `handOut` pushes a hand target that falls inside the chest (+4 cm, eased at the trunk's ends) out to its surface.
     - `armOut` turns the elbow round the shoulder→hand line by the smallest angle that keeps the arm ≤ 0.2 deep.
     - `bendOf` blends only (`branch`): when two blended strokes' elbows are > 0.6 π apart, the elbow goes round the side that doesn't pass into the chest.
   - Result: ALL PASS, 234 runs, 118,170 poses, arm-in-chest check included. In the in-game sims (Sinner/clay, Shelton/grass, Federer/hard; 40 rallies each, 120/120 hits), joints stay ≤ 20.9 m/s and the blend weight changes ≤ 0.2 per frame.
2. **Low balls (0.5 m): out of reach and racket into the legs.** The drop key puts the hand 0.25–0.30 m below the contact height (0.20 m off the ground). The pelvis drop does not follow the ball height. So the arm locks straight, it is short by up to 0.74 m, and on BH1 the racket goes through the shin (0.006 m). In `sample`, deepen `drop` (knee bend) as `zc` falls. Or clamp the offset so the hand stays reachable. Film low-ball contact is 0.45 H (SOURCED), so this case is real.
3. **FH hand speeds up after contact** (14.4 m/s at +0.146 s, then a stop within ~25 ms). Check the 0.40 m keep-out in `pose`: a hard push-out puts a corner in the path. A soft keep-out (like the soft reach) should fix it.
4. **BH2 front-foot step** comes ~0.4 s early (film −0.21 s). Add a step key (`fR` moving in from about −0.30 to −0.20 s), and check foot sliding.
5. **Smash contact elbow 22°**: straighter needs `softK` lower for overheads, or a higher target. The adduction is at its limit (−19.8° vs −20°) at +0.33 s.
6. **Wrist**: add a real wrist frame (palm normal from the grip) and clamp flexion/extension (80 / 70°) and deviation (−20 / +30°) from joints.json. Today `u` and `n` are free.
7. **FH front foot turns 32° flat on the ground.** Lift its heel a little (`heel` 0.2–0.3) after contact so it pivots on the ball of the foot.
8. **Test margin**: the FH's fastest joint is 21.8 m/s against the test's 22 m/s limit. Any FH key change can trip it. Worth knowing before tuning.
9. **Add my checks to the test**: arm-in-chest (ellipse) is in (Dec 5). Still to add: racket-to-legs, racket-to-free-arm and the chest-clip frame count. The current test missed every problem in this review.
