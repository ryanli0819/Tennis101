/* WALK GAIT — foot-locked walk used by the locker-room walk-on (src/walkon/walkon-scene.js).
   The match run cycle (src/animation/run-cycle.js) is a RUN: stance ~38 %, flight, phase advanced by a
   speed clock that is not distance/stride. Played at a walking pace the stance foot skates (the moonwalk)
   and both feet leave the ground. This file is the walk. It does not move the match.

   SOURCED stride and cadence — Öberg T, Karsznia A, Öberg K. Basic gait parameters: reference data for
   normal subjects, 10–79 years of age. J Rehabil Res Dev. 1993;30(2):210–223. Men 20–29, n = 15:
     normal gait: step length 61.6 cm, step frequency 1.98 /s
     fast gait:   step length 71.2 cm, step frequency 2.34 /s
   Stride length = 2 × step length. Stride cadence = step frequency / 2.
   Ground speed = stride length × stride cadence, which is step length × step frequency.
   (The paper also prints mean speeds of 122.7 cm/s and 162.6 cm/s. Those are means of each subject's
   speed, not the product of the mean step and the mean frequency. The model uses the product so the
   body cannot outrun or lag the feet.)

   SOURCED height scaling — Hof AL. Scaling gait data to body size. Gait Posture. 1996;4:222–223.
   Dimensionless step length = step / stature, dimensionless frequency = frequency × √(stature / g).
   Stride scales with stature. Cadence scales with 1/√stature. Speed therefore scales with √stature.
   GAME-DESIGN: the reference stature is 1.80 m. Öberg 1993 does not print the sample's mean height;
   1.80 m is only the ruler the ratio is applied against.

   SOURCED pelvis — Perry J, Burnfield JM. Gait Analysis: Normal and Pathological Function. 2nd ed.
   Thorofare, NJ: SLACK; 2010. Chapter 7 (Head, Trunk, and Pelvis):
     transverse rotation: total arc 10° (5° forward at initial contact, 5° backward at terminal stance)
     coronal obliquity: the contralateral pelvis drops an average of 4°
     sagittal tilt: an additional 4° across the cycle (here ±2°, two tips per stride, as Perry describes)
   Stance is 60 % of the gait cycle at free speed (Perry, ch. 1 / normal free gait). Swing is the rest.
   Rotation and obliquity are one smooth sine per stride. They ease toward 0 when the body stops.
   Nothing in this file rectifies a signal (no max(0, sin)), which is what made the old hip twist spike.

   GAME-DESIGN (placement only, not the ranges above): the foot meets the ground 0.30 of a stride ahead
   of the pelvis, so it sits under the hip at mid-stance; the feet are 0.10 × (H / 1.80) m apart; the
   swing foot clears 0.06 × (H / 1.80) m. Arms are the negation of the same-side foot's forward offset.

   Hot path (seed / advance / apply / toYaw): no new objects, arrays or closures. Every number lives
   on the state from make(). */
(function (root) {
  const H_REF = 1.80;                         // GAME-DESIGN ruler for Hof 1996; see the header
  const STEP_N = 0.616, FREQ_N = 1.98;        // SOURCED Öberg 1993, men 20–29, normal
  const STEP_F = 0.712, FREQ_F = 2.34;        // SOURCED Öberg 1993, men 20–29, fast
  const STRIDE_N = 2 * STEP_N, CAD_N = FREQ_N / 2;
  const STRIDE_F = 2 * STEP_F, CAD_F = FREQ_F / 2;
  const STANCE = 0.60;                        // SOURCED Perry: stance is 60 % of the gait cycle
  const LEAD = 0.30;                          // GAME-DESIGN: fraction of the stride, foot ahead of the pelvis at heel strike
  const LAT0 = 0.10;                          // GAME-DESIGN metres at H_REF, half the step width
  const LIFT0 = 0.06;                         // GAME-DESIGN metres at H_REF, swing clearance
  const ROT = 5 * Math.PI / 180;              // SOURCED Perry: ±5° transverse
  const OBL = 4 * Math.PI / 180;              // SOURCED Perry: ±4° obliquity (4° drop, each side in turn)
  const SAG = 2 * Math.PI / 180;              // SOURCED Perry: additional 4° sagittal tilt, as ±2°
  const TAU = Math.PI * 2;
  const SPRITE_W = 0.30;                      // same width fraction as SpriteRig / drawPlayer (w = h × 0.30 × build)

  function make() {
    return {
      x: 0, y: 0, hx: 0, hy: 1, dist: 0, phase: 0, frac: 0, prev: 0, t: 0,
      h: 0, mode: "", stride: 0, cadence: 0, speed: 0, speedUsed: 0, cadenceUsed: 0,
      lx: 0, ly: 0, lz: 0, lHold: 0, lOffX: 0, lOffY: 0,
      rx: 0, ry: 0, rz: 0, rHold: 0, rOffX: 0, rOffY: 0,
      tx: 0, ty: 0, alongL: 0, alongR: 0, armL: 0, armR: 0,
      sk: 1, ck: 1, rot: 0, obl: 0, sag: 0, bob: 0, hop: 0, hopAmp: 0, lat: 0, liftH: 0, live: 0,
    };
  }

  function bind(st, H, mode) {
    if (!(H > 0)) throw new Error("WalkGait: height must be a positive number of metres");
    const m = mode === "fast" ? "fast" : "normal";
    if (st.h === H && st.mode === m && st.stride > 0) return;
    const s = H / H_REF, r = Math.sqrt(H_REF / H);          // Hof 1996: stride × stature, cadence × 1/√stature
    st.h = H; st.mode = m;
    st.stride = (m === "fast" ? STRIDE_F : STRIDE_N) * s * st.sk;                 // sk, ck: his own stride and cadence (walk-style.js), 1 = normal
    st.cadence = (m === "fast" ? CAD_F : CAD_N) * r * st.ck;
    st.speed = st.stride * st.cadence;                      // ground speed = stride × cadence, exactly
    st.lat = LAT0 * s; st.liftH = LIFT0 * s;
  }

  /* World point where a foot would strike when the pelvis has travelled strikeDist, written to st.tx/ty. */
  function putStrike(st, strikeDist, left) {
    const ds = strikeDist - st.dist, lead = LEAD * st.stride, lat = (left ? 1 : -1) * st.lat;
    const px = -st.hy, py = st.hx;                          // left of the heading
    st.tx = st.x + st.hx * (ds + lead) + px * lat;
    st.ty = st.y + st.hy * (ds + lead) + py * lat;
  }

  function lock(st, left, strikeDist) {
    putStrike(st, strikeDist, left);
    if (left) { st.lx = st.tx; st.ly = st.ty; st.lz = 0; st.lHold = 1; }
    else { st.rx = st.tx; st.ry = st.ty; st.rz = 0; st.rHold = 1; }
  }

  function release(st, left) {
    if (left) { st.lOffX = st.lx; st.lOffY = st.ly; st.lHold = 0; }
    else { st.rOffX = st.rx; st.rOffY = st.ry; st.rHold = 0; }
  }

  /* Swing foot: from its toe-off point toward the next strike. u in 0..1. Lift is vertical only. */
  function swing(st, left, u, strikeDist) {
    putStrike(st, strikeDist, left);
    const ox = left ? st.lOffX : st.rOffX, oy = left ? st.lOffY : st.rOffY;
    const su = u * u * (3 - 2 * u);                         // smoothstep, no velocity step at toe-off or strike
    const x = ox + (st.tx - ox) * su, y = oy + (st.ty - oy) * su;
    const z = Math.sin(Math.PI * u) * st.liftH;
    if (left) { st.lx = x; st.ly = y; st.lz = z; } else { st.rx = x; st.ry = y; st.rz = z; }
  }

  function inStance(frac, left) {
    if (left) return frac < STANCE;                         // left: heel strike at 0, toe-off at 0.60
    return frac >= 0.5 || frac < 0.1;                       // right: heel strike at 0.50, toe-off at 0.10 (wraps)
  }

  function poseFeet(st) {
    const f = st.frac, L = st.stride, laps = Math.floor(st.phase);
    const leftStrike = laps * L, rightStrike = (f >= 0.5 ? laps : laps - 1) * L + 0.5 * L;
    const nextLeft = (laps + 1) * L, nextRight = (f >= 0.5 ? laps + 1 : laps) * L + 0.5 * L;
    if (inStance(f, true)) { if (!st.lHold) lock(st, true, leftStrike); else st.lz = 0; }
    else {
      if (st.lHold) release(st, true);
      const u = (f - STANCE) / (1 - STANCE);
      swing(st, true, u < 0 ? 0 : u > 1 ? 1 : u, nextLeft);
    }
    if (inStance(f, false)) { if (!st.rHold) lock(st, false, rightStrike); else st.rz = 0; }
    else {
      if (st.rHold) release(st, false);
      const u = f < 0.5 ? (f - 0.1) / 0.4 : 0;
      swing(st, false, u < 0 ? 0 : u > 1 ? 1 : u, nextRight);
    }
  }

  function angles(st, dt) {
    const walkK = st.speed > 0 ? Math.min(1, st.speedUsed / (st.speed * 0.35)) : 0;
    const tgtR = walkK * ROT * Math.cos(TAU * st.frac);
    const tgtO = walkK * OBL * Math.sin(TAU * st.frac);
    const tgtS = walkK * SAG * Math.sin(2 * TAU * st.frac);
    const e = dt > 0 ? 1 - Math.exp(-dt * 10) : 1;
    st.rot += (tgtR - st.rot) * e;
    st.obl += (tgtO - st.obl) * e;
    st.sag += (tgtS - st.sag) * e;
    st.bob = walkK * 0.012 * (1 - Math.cos(2 * TAU * st.frac));   // GAME-DESIGN 1.2 cm, two bobs per stride, vertical only
    st.hop = st.hopAmp > 0 ? Math.abs(Math.sin(st.t * Math.PI * 2.2)) * st.hopAmp : 0;
    st.alongL = (st.lx - st.x) * st.hx + (st.ly - st.y) * st.hy;
    st.alongR = (st.rx - st.x) * st.hx + (st.ry - st.y) * st.hy;
    if (st.speedUsed < 0.15) { st.armL = 0; st.armR = 0; }
    else { st.armL = -st.alongL; st.armR = -st.alongR; }          // each arm opposite its own leg
  }

  function seed(st, x, y, hx, hy, H, mode) {
    bind(st, H, mode);
    const d = Math.hypot(hx, hy) || 1;
    st.x = x; st.y = y; st.hx = hx / d; st.hy = hy / d;
    st.dist = 0; st.phase = 0; st.frac = 0; st.prev = 0; st.t = 0;
    st.speedUsed = 0; st.cadenceUsed = 0;
    st.lHold = 0; st.rHold = 0;
    lock(st, true, 0);                                          // left heel strike now
    lock(st, false, -0.5 * st.stride);                          // right is still down from the previous strike
    st.live = 1;
    angles(st, 0);
  }

  function advance(st, dt, H, gx, gy, mode) {
    if (!st.live) seed(st, gx, gy, 0, 1, H, mode);
    bind(st, H, mode);
    if (!(dt > 0)) { st.speedUsed = 0; st.cadenceUsed = 0; angles(st, 0); return; }
    st.t += dt;
    let dx = gx - st.x, dy = gy - st.y, dist = Math.hypot(dx, dy);
    let step = Math.min(st.speed, 0.28 + 2.4 * dist) * dt;      // slow down over the last half metre: nobody stops dead from a walk
    if (dist < 1e-6 || step <= 0) { st.speedUsed = 0; st.cadenceUsed = 0; }
    else {
      if (step > dist) step = dist;
      st.hx = dx / dist; st.hy = dy / dist;
      st.x += st.hx * step; st.y += st.hy * step; st.dist += step;
      st.speedUsed = step / dt;
      st.cadenceUsed = st.speedUsed / st.stride;               // speedUsed = stride × cadenceUsed, this frame
    }
    st.prev = st.phase;
    st.phase = st.dist / st.stride;
    st.frac = st.phase - Math.floor(st.phase);
    // poseFeet locks a foot once, on the first frame of its stance, and does not write that
    // world point again until toe-off. Clearing the hold here would skip the toe-off save and
    // the foot would jump. Stance membership alone drives it.
    poseFeet(st);
    angles(st, dt);
  }

  /* Inverse of SpriteRig.yawAngle: a pelvis angle in radians → the -1..1 yaw drawPlayer / the rig expect,
     so the drawn angle IS this angle (5° stays 5°, it does not become the old ~30° take-back). */
  function toYaw(rad) {
    const a = Math.abs(rad);
    if (a < 1e-12) return 0;
    return Math.sign(rad) * (1 - Math.cos(a)) / 0.36;
  }

  /* Write the locked feet into an existing run-cycle frame. Screen index k follows SpriteRig:
     anatomical right when ((k ? 1 : -1) * R) > 0. No new objects. */
  function apply(A, st, H, build, R) {
    const Wd = SPRITE_W * build * H;
    if (!(Wd > 0)) throw new Error("WalkGait.apply: build and height must be positive");
    for (let k = 0; k < 2; k++) {
      const right = ((k ? 1 : -1) * R) > 0;
      const x = right ? st.rx : st.lx, y = right ? st.ry : st.ly, z = right ? st.rz : st.lz;
      const f = A.feet[k];
      f.dx = (x - st.x) / Wd; f.dy = (y - st.y) / H; f.lift = z / H; f.sole = 0;
      const kn = A.knees[k]; kn.dx = 0; kn.dy = 0;
      A.arms[k] = ((right ? st.armR : st.armL) / st.stride) || 0;
    }
    A.turn = 0; A.lean = 0; A.headTurn = 0;
    A.bob = st.bob; A.obliquity = st.obl;
  }

  const api = {
    make, seed, advance, apply, toYaw, bind,
    H_REF, STANCE, ROT, OBL, SAG, LEAD, SPRITE_W,
    // the published inputs, so a test can recompute speed = stride × cadence from the citation
    STEP_N, FREQ_N, STEP_F, FREQ_F,
  };
  root.WalkGait = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
