# Lane: mistakes

Each line: what went wrong → how it showed → what to do now.

- **Leftovers from the last point.** The point clock restarts at 0, so an old time looked like now → a swing at no ball, and a free PERFECT split → reset every new per-player time in `startRally`. Proof: `Bench.ghosts` in `tools/body3d/bench.js`, cd45cd5, `agents/controls-designer/LOG.md` (r4).
- **"All tests passed" that was not true.** A second call on the page's last line broke the start page test, and the release note still said all passed → the next commit had to repair both → run all tests after your last edit and paste the counts. Proof: 114a844, `tests/start-first.jsc.js`.
- **A measuring tool with a frozen clock.** It advanced 1/60 ms a frame instead of 1000/60, so the lean never came in and the error read as nearly zero → the reviewer measured it while running and found up to 0.15 m → check that the tool shows a known fault first. Proof: `agents/racket-coach/LOG.md` (r1, r2).
- **A test that cannot fail.** The walk check accepted a sole held still on the screen, even with the court moving under it → it had to be rewritten → break the thing on purpose once and see the test go red. Proof: b529210.
- **Fixing the number and losing the look.** A rim made the ball measure clearer → the user asked why it was there → read the look lane before you solve by measurement. Proof: `agents/pov-camera/LOG.md` (Dec 10), a5195e5.
- **Taking a choice away to be realistic.** Low and late balls dropped one side → the user wanted both → make it riskier instead. Proof: ad86efe, `tests/both-sides.jsc.js`.
- **A copied id brings its art along.** Ball kids made from a pro's record drew his picture → helpers walked about with his face → give extras their own flag. Proof: 72fb0ca.
- **One formula in two places.** Replay, net and rules files each repeat something in the game → they drift apart silently → search for the constant before you change it. Proof: "change both together" in `docs/HOW-IT-WORKS.md`.
- **A copy nobody rebuilds.** The demo was three weeks behind and left out the players' pictures and joint data → nothing warned anyone → see the shipping lane. Proof: 170341a.
- **A patch on top of a patch.** A push added to keep hands out of the body switched on at the edge → a hand jumped 0.4 m in one frame → fix the step that makes the pose. Proof: dff28e9, f8e5a7f.
- **Saying more than was checked.** Emulated touch, a hidden pane or one pro is not "works everywhere" → name what you did not check. Proof: "Open problems" in `agents/controls-designer/LOG.md`.
- A pose with an on/off switch (hand on the racket or not) jumps half a metre in one picture, and it hides because it is rare: once a minute of play. Give every switch a weight that takes about 0.15 s, and measure long. Proof: `holdFree` in `index.html`, `tests/free-hand.jsc.js`.
