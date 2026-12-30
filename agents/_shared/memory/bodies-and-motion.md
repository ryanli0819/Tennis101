# Lane: bodies and motion

- Contact is fixed. A layer that changes how a stroke or serve looks never moves the hand, the time or the ball at contact. Proof: headers of `src/body/stroke-forms.js` and `src/serve/serve-form.js`.
- Check all 22 pros, both serves, near and far, before and after, in numbers. Proof: `Bench.check`, `Bench.serveCheck`, `Bench.smooth`, `Bench.handCheck`, `Bench.tossCheck` in `tools/body3d/bench.js`.
- Bones keep their length: when you push a hand or an elbow, solve the whole arm again. Proof: `handsOut` in `index.html`, 3923e36.
- A fix that helps serves can hurt strokes (keeping bone lengths in `handsOut` did). Measure both. Proof: 3923e36.
- His right shoulder is always the right one. Guessing the side again in mid-motion turned bodies and arms inside out. Proof: 18b4090.
- Smooth by working the pose out ahead (`serveTrack`, `ServeSmooth`). A push or speed limit added per frame afterwards is what jerks. Proof: `tests/serve-smooth.jsc.js`, dff28e9.
- A correction eases in before the edge it guards. One that switched on at the edge threw a hand 0.4 m in one frame. Proof: f8e5a7f.
- Moving a joint moves its children: a shifted ankle without its heel and toe pointed the shoe backward. Proof: `tests/serve-shoes.test.mjs`, c9305b3.
- After any stroke key change, the page `src/body/test/stroke-chain.test.html` must read ALL PASS; `fhPower` is already close to the joint speed limit. Proof: `agents/body-animator/LOG.md`.
- Left-handers are Shelton, Tien and Nadal, read only from `src/players/handedness.js`. Their own clips are already left-handed, so mirror a borrowed clip once and their own never. Proof: `src/body/test/lefty-backleg.test.mjs`, `agents/serve-analyst/LOG.md`.
- A planted foot stays put while the body passes over it. Proof: `tests/walk-gait.test.mjs`, `SERVE_TOE` in `index.html`.
- One camera sees shape but not depth, so clip depth is always weak. To follow a real serve use the `triangulate-serve` skill. Proof: `src/serve/motion/MOTION_NOTES.md`, `.claude/skills/triangulate-serve/SKILL.md`.
- Two drawers exist: the 3D body and the flat figure for devices without WebGL. A new pose must work in both, and any drawer that shows a racket passes `rk` and calls `Body3D.fist`. Proof: `body3dOn` in `index.html`, "Hands" in `docs/HOW-IT-WORKS.md`.
- The computer between points walks (`aiWalk`), it does not sprint: full input over half a metre made its ankles jump 11-16 m/s in one picture (`TowelCheck.run(ids, false)`).
- Two people close together: measure racket to body, not only looks. The racket went through the ball kid for 14 of 22 pros and nobody saw it (`TowelCheck.run`, last number). A facing that changes in one picture throws whatever is held half a metre, so turn at a rate.
- A pose is checked against the joint limits before anyone sees it. The first slide had the thighs 170 degrees apart, and 1 in 7 poses in play was impossible, because every check looked at speed, hands and bones and none at the hips. Run `Limits.play()` and `Limits.raw()` (`tools/body3d/limits.js`); raw shows which move to repair, since `HumanLimits.fit` hides it. Proof: `src/body/human-limits.js`, `tests/human-limits.jsc.js`.
- On the run the hips face where he runs and the shoulders stay with the ball. A knee's direction turns with its leg: "forward" alone flips over when the leg is straight behind him. Proof: `hipA` in `index.html`, "THE KNEE'S WAY FORWARD" in `src/body/sprite-rig.js`.
