# Lane: controls and phone

- Nothing moves the player for him. Helpers may cap speed, never steer. Proof: `nearBallSlow` in `index.html`, the opening of `CLAUDE.md`.
- He answers at once: the user found earlier movement "too lagged, and is hard to control". Proof: comment in `bodyStats` in `index.html`.
- No on-screen buttons and no selectable text during play; on phones no toasts or small lines either. Proof: `PHONE` in `index.html`, `docs/controls/PHONE-CONTROLS.md`.
- A changed control changes its card too, and every place that names the key. One removed key was still named in five places. Proof: `CARDS` in `src/hud/how-to.js`, `agents/controls-designer/LOG.md` (Dec 8).
- One writer for shared input state: `setSliceArmed(on)` is the only thing that arms a slice. Proof: `index.html`, `agents/controls-designer/LOG.md` (Nov 18).
- Touch distances scale with the screen and moves are timed from the touch, not the lift. Proof: `scaleFor` in `src/controls/gestures.js`, `docs/controls/PHONE-CONTROLS.md`.
- Two fingers mean pause, so no other move may use two fingers landing together. Proof: `src/hud/pause-tap.js`, `src/hud/pause-tap.test.mjs`.
- A quick jab of the stick thumb can read as a flick: try a new gesture while the other thumb steers. Proof: "Open problems" in `agents/controls-designer/LOG.md` (Nov 18).
- Look at 320 to 400 px wide, phone landscape and desktop; the HUD covers no player and no ball. Proof: "Conventions" in `docs/HOW-IT-WORKS.md`.
- Gap: gestures were only tested with emulated touch, never on a real phone. Say so in your report until someone has. Proof: `agents/controls-designer/LOG.md`.
