# Lane: look

- The players, the ball and the lines are the brightest things on screen; everything behind play is mixed toward its backdrop. Proof: `CALM` in `src/court/venue.js`; measure the ball with `CourtBench.contrast()` in `tools/court/bench.js`.
- The ball is one size at every distance, with no outline, rim or halo. A dark rim once measured as better contrast on lobs and the user rejected it a week later: solve contrast in the background or the trail. Proof: `tests/ball-size.jsc.js`, `agents/pov-camera/LOG.md` (Dec 10), a5195e5.
- Nothing else may look like a ball: no ball-yellow or near-white in the crowd, flying specks stay tiny. Proof: "Ball" and "3D court" in `docs/HOW-IT-WORKS.md`, `src/court/particles.js`.
- Court lines are filled shapes, never strokes: a stroke takes the round ends the player drawing left behind and pokes past the corners. Proof: `tests/line-joints.jsc.js`.
- Look at hard, clay and grass, near and far. The pictures of the pros show only the hard-court kit, and its colour once showed through on the other two. Proof: 8a660c3, `paint` in `src/body/body3d.js`.
- Fine regular patterns turn into bars far away: blend them into a coarser, even one. Proof: a54942d (`src/court/court3d.js`).
- A flat picture wrapped round a body smears on the side. Paint the side by hand and look at it from the side. Proof: b864106, `groom` in `src/body/body3d.js`, `Bench.look` in `tools/body3d/bench.js`.
- Human things are made of parts that join (face, neck, jaw, hands, shoe), not one tube. Proof: 73b7b26, "Parts, not one tube" in `docs/HOW-IT-WORKS.md`.
- Court colours are set in `SURFACES` in `index.html` and the 3D floor keeps them exactly, because the ball's contrast depends on them. Proof: header of `src/court/court3d.js`.
- Sponsors, rackets and shoes carry no real brand or logo. Proof: `SPONSORS` in `src/court/venue.js`, header of `src/racket/paint.js`.
- During play there are no buttons, name tags or speed readouts, and the scoreboard stays as described. Proof: "Scoreboard layout" in `docs/HOW-IT-WORKS.md`, "Known conflicts" in `agents/README.md`.
