# Lane: ball and rules

- One in/out rule for rally balls and serves; touching the paint is in. Change it only in `src/court/line-calls.js`. Proof: `tests/line-calls.jsc.js`.
- One flight formula. The challenge replay flies the same one, so change `flightZ` in `index.html` and `src/hud/var-review.js` together. Proof: `tests/ball-size.jsc.js` (replay part).
- One bounce rule, and it writes only `sh.end`, `sh.t2` and `sh.kick`, so replay, online and swing timing keep working. Proof: `src/ball/bounce.js`, `tests/bounce.jsc.js`.
- Every ball meant to cross clears the net where it crosses, not only at the middle. Proof: `settleFlight` in `index.html`, 1a00e9f.
- Net height is written twice, in `src/court/ball-kids.js` (`netH`) and in the 3D net of `src/court/court3d.js`: change both. Proof: "3D court" in `docs/HOW-IT-WORKS.md`.
- The computer plays by your rules: same body physics, same miss table, same smash timing. Proof: `agents/pov-camera/LOG.md`, `docs/play/OPPONENTS.md`.
- Left and right are always on offer. A hard ball raises the risk of a side; it never removes it. Proof: `tests/both-sides.jsc.js`, ad86efe.
- A smash never comes back as a smash or a flat drive. Proof: `tests/smash-return.jsc.js`.
- Serves must bounce; other balls may be taken out of the air on your own side. Proof: "Volleys" in `docs/HOW-IT-WORKS.md`.
- A change to speed, reach, bounce or misses can move the balance: compare `Sim.run` on hard, clay and grass before and after. Proof: `tools/body3d/sim.js`, "One bounce rule" in `docs/HOW-IT-WORKS.md`.
- Scoring is plain state with no drawing in it. After any change there run `jsc tests/scoring.jsc.js`: it reads the real functions out of `index.html`.
- The computer's shot is picked in one place, `ShotMix.pick`, once per ball. Two extra chances of a slice left elsewhere made it slice in most rallies. Proof: `tests/shot-mix.jsc.js`, `his` in `Sim.run`.
