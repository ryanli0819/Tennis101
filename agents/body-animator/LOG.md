# Body Animator · log

## 2026-12-10 · POWER-LOB-STRETCH §1: fhPower, bhPower (+ one-handed), fhStretch, bhStretch
Branch `body-animator/power-stretch` (from `claude/power-lob-stretch` 5948fab).

**Done**
- `src/body/stroke-chain.js` (v0.5.0): four new kinds, all GAME-DESIGN (STROKES-REPORT.md has no film of either):
  - `fhPower`: earlier, bigger unit turn (−0.55 s, 28° X-factor), deeper load (pelvis 5 cm lower than FH), "pat the dog" drop
    (racket head 0.5 m below the hand, FH 0.4), hips lead the chest by ~60 ms, contact further in front (MEASURED in the test
    page: grip 0.75 m ahead of the front hip vs FH 0.46, arm nearly straight), level path with a square face through +0.05 s,
    back foot off the ground (new key field `lift`, ankle 7 cm higher than FH at +0.12 s), lands on the right foot, full wrap
    finish at +0.20 s.
  - `bhPower` (two hands) and `bhPower1` (Federer, Tsitsipas: `keysFor("bhPower", { oneHanded: true })`): bigger turn
    (back to the net), lower drop, long extension along the line, high two-hand finish / arms split wide.
  - `fhStretch` / `bhStretch`: long last lunge (front knee ~90°, back leg near straight, pelvis 0.57 m at a 1.91 m pro),
    trunk out over the front leg, arm at near full length (elbow 46° at zero extra reach, 11° at +0.5 m), short block +
    flick, recovery push. Extra reach: `ctx.reach` (= `p.stretchReach`, clamped 0..0.5 m) lengthens the lunge (hand, pelvis,
    both feet, lean, knee load) via the key field `rx`; never just a longer arm. The backhand stretch is one-handed.
  - `fadeFor(a, b)` (0.25 s, 0.35 s for a power/stretch side change), `STYLE_SWITCH` ({ until −0.20, fade 0.25 }) and
    `styleSwitchOk`, used by both strokeFK and the test. `activation`: power chain −20 ms, stretch wrist ×0.4.
- `index.html` (small): `strokeKind(…, style)` (smash > slice > stretch > lob > power > drive); a style counts only from the kind
  lock on (tau ≥ −0.25), then a same-side late switch drive → power/stretch is allowed until −0.20 s with a 0.25 s fade;
  `keysFor` gets `oneHanded`; `ctx.reach = p.stretchReach`. `stroke-chain.js?v=0.5.0`.
- Test (`src/body/test/stroke-chain.test.html`): the 5 new kinds in the full sweep (3 heights × both hands × 5 contact heights;
  stretch × 4 extra reaches 0–0.8 m), all 22 pros on fhPower/bhPower/fhStretch/bhStretch at their own hand, cross-side
  blends, late style switches. **ALL PASS — 743 runs, 375 215 poses** (browser, 127.0.0.1:8111, run 3 times; also JSC).

**Worst margins of the new kinds** (limit): twist 28.7° (30), knee 92.7° (137), elbow 145.0° (145: the IK clamp, as for
fh/bh2), joint speed fhPower 98 % of 22 m/s × H/1.85 (Zverev, elbow at −0.025 s; blends into fhPower 95 %, into fhStretch
91 %; bhPower 74 %, bhPower1 77 %, stretches 32–33 %), arm depth 0.23 (0.3), racket in trunk 0, bone error < 1e-15 m, min z
0.07 m.

**Open problems**
- fhPower runs at 98 % of the joint-speed limit on the tallest pro: any change to its keys needs the test rerun.
- Contact is +0.29 m further in front than FH, not the ~0.45 m asked: the arm is already straight; more needs more body travel.
- A stretch only animates if `p.strokeStyle` is set by −0.20 s. A slice keeps the slice motion (no slice → stretch blend):
  late fhSlice → fhStretch made the free elbow jump (34 m/s). Cross-side stretch ↔ stretch blends are not swept (cannot
  happen once a style counts only from the lock).
- `mix()` blends hands round a fixed chest axis at x = 0; a 0.4 m lunge is far from it. Moving the axis or blending
  body-relative both broke other blends (fh → smash up to 250 m/s). The stretch keys were shaped around it instead (free
  arm on the drive's own track until contact).

**Next step**
Read `Anim.stanceFor(p, ballSide, timeToContact)` (now on claude/power-lob-stretch, src/animation/run-cycle.js) in strokeFK
and pick open / semi / closed foot keys for fh, fhPower and the stretches; rerun stroke-chain.test.html (must stay ALL PASS)
and watch a power drive and a stretch in a match at 0.25× speed.
