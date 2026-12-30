# Lane: speed and fallbacks

- The bar: the slow end of the frame times (p95) stays within 1 ms of `main`, and nothing new is allocated per frame in play. Measure old and new in turns, three passes or more. Proof: `docs/handoff/STANDING-RULES.md` section 3, `docs/handoff/WORKFLOW.md`.
- Missing **hardware** gets a fallback: no WebGL2 or a lost chip gives the flat court and the flat figure, and play goes on. Proof: `webglcontextlost` in `src/court/court3d.js` and `src/body/body3d.js`.
- Missing **data** gets no stand-in: show `null` with the reason, or skip the thing. Proof: `docs/handoff/STANDING-RULES.md` sections 1 and 4.
- A slow device loses effects before it loses speed. Proof: `FX.slow` in `index.html`.
- Reduced motion means no particles, no blur, no trails, and cameras that cut instead of glide. Proof: `prefers-reduced-motion` in `index.html`, "3D court" in `docs/HOW-IT-WORKS.md`.
- Still things are painted once into a layer and repainted only when the camera moves. Put a new still object in a layer. Proof: `drawStadium`, `floorLayer` and `netLayer` in `index.html`.
- Change picture quality only at the start of a frame. In mid camera move it jumped the view and left one frame blank. Proof: 995ed58.
- Many bodies at once are baked into one picture (the start page's 22). Proof: `tools/body3d/lineup.py`, 26f51c3.
- A hidden browser pane stops the page's own clock. Step `frame(t)` by hand there, and take no speed numbers from it. Proof: `agents/pov-camera/LOG.md`.
- A test that counts garbage collection needs a control that must fail, and one thread, or it flakes. Proof: `tests/racket-reach.test.mjs`, `agents/racket-coach/LOG.md` (r5).
- Gap: no speed was measured on a real phone. Proof: "3D court" in `docs/HOW-IT-WORKS.md`.
