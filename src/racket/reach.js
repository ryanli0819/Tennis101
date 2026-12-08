/* src/racket/reach.js — THE RACKET IN THE PRO'S OWN REACH (HQ-20261207-001.PM.10). Owner: racket-coach.
   Why: racketPose (index.html) places every grip in fixed court metres, the same for all 22 pros (POSE table: e.g. ready
   W(0.40, 0.18, 0.96), return stance W(0.22, 0.42, 0.80); no H factor, no bodyOf), and the free hand holds the throat at
   RACKET.handle + 0.06 m up the shaft. Those numbers were tuned on the old sprite, whose arms stretched to any target. On the
   true-scale rig (src/body/sprite-rig.js, PM.6) an arm is exactly (upperArm + forearm + gripFromWrist) x bodyOf(id) x H long,
   so a target beyond it is pulled in by the IK and the hand (and the racket, or the free hand on the throat) falls short.
   MEASURED before r1 (work/HQ-20261207-001.PM.10/racket-coach/evidence): up to 0.33 m on the free hand and 0.26 m on the
   racket hand, return stance, Zverev worst (short forearm 0.125 H at visHeight 2.08 m).
   Where it is used (r1): ONLY as a guard inside index.html racketPose, after racketPose has re-targeted the table's grips to this pro
   (RACKET TARGETS PER PRO: offsets scaled by his reach / RP_REF.reach from his own shoulder). racketPose passes ESTIMATED shoulders
   (0.15 x build x H to each side, B.shoulderZ x H up) and applies t scaled by its fade e (e = 0 at chain weight >= 0.95: contact is the
   table's own number). drawPlayer then solves the rig ONCE (no second SpriteRig.solve). What is left for the guard is what the rig's
   turn, lean and bend change: MEASURED <= 0.03 m in ready and the return stance (tests/racket-reach.test.mjs).
   r2 (0.3.0): racketPose passes the shoulders the rig builds this frame (spriteShoulders below: lean, turn, bend, crouch, tilt, hop from
   drawPlayer's run-cycle frame), not a square upright estimate: running with a held pose (the return stance side-running at 3.4-5.5 m/s)
   was up to 0.09 m short on the racket arm and 0.15 m on the free hand with the r1 estimate (MEASURED).
   What fit() does: it MOVES THE WHOLE RACKET by the smallest translation t that puts
     - the racket-hand target within this pro's racket-arm reach of his racket shoulder, and
     - when the free hand is on the racket (two hands, or on the throat), the free-hand target within his free-arm reach of his
       free shoulder (it moves by the same t, so it stays on the same spot of the racket).
   Only a translation: the racket's direction u and face n (clock angle, lay-back, open/closed face) are not touched, so every
   pose keeps its own shape; nothing is replaced by a template. A target already in reach is returned unchanged (t = 0).
   The smallest t is the projection of 0 onto the intersection of two balls (Dykstra's alternating projections, exact for
   convex sets). Reach = MARGIN x (upperArm + forearm + gripFromWrist) x bodyOf(id) x H, MARGIN 0.995 (GAME-DESIGN: just
   inside the rig's own 0.999 limit, sprite-rig.js ikInto).
   Hand: fit() never decides it. The shoulders come from the caller (the rig, whose racket side is R x handSign, i.e.
   HANDEDNESS.lefty(id)); there is no mirror here.
   No fallback body: StrokeChain.bodyOf throws NO_ID / NO_BODY for an unknown pro; a missing H or shoulder throws.
   Works in the browser (window.RacketReach) and in node (module.exports). */
(function (root) {
  const API = 1, VERSION = "0.4.0", MARGIN = 0.995, ITER = 200, EPS = 1e-10;
  const SC = root.StrokeChain || (typeof require === "function" ? (require("../body/stroke-chain.js"), root.StrokeChain) : null);
  if (!SC || !SC.bodyOf) throw new Error("src/racket/reach.js: src/body/stroke-chain.js (StrokeChain.bodyOf) must load first");
  class RacketReachError extends Error { constructor(code, msg) { super(msg); this.name = "RacketReachError"; this.code = code; } }
  /* MEASURED (node 24 / V8, the test rig's vm page): Math.sqrt, Math.min, Math.max (and Math.sign, acos) calls in hot code box their doubles (16 B each,
     per call); x ** 0.5 (= sqrt, fdlibm pow special case), a ternary, sin, cos and abs do not. The per-frame code below therefore uses
     those, and no Math.hypot (it allocates its arguments). */
  const isF = v => typeof v === "number" && v - v === 0;                                    // finite number (Number.isFinite boxes its argument in the rig's vm page: MEASURED 16 B per call)
  const isV = a => !!a && isF(a.x) && isF(a.y) && isF(a.z);
  /* Bar = settled play, r − main ≤ 0 KB/frame; post-code-flush transient is logged, not gated.
     Everything below that runs every frame (fitInto, spriteShoulders, projBall, d3) allocates nothing: caller-owned outputs,
     module-level scratch, scalars, x ** 0.5 instead of Math.sqrt / Math.hypot, ternaries instead of Math.min / Math.max, and
     isF() instead of Number.isFinite (see the MEASURED note above). fit() is the allocating wrapper (tests, tools). */
  const d3 = (ax, ay, az, bx, by, bz) => { const x = ax - bx, y = ay - by, z = az - bz; return (x * x + y * y + z * z) ** 0.5; };
  const ZERO = Object.freeze({ x: 0, y: 0, z: 0 });
  const L = { feasible: true, reach: 0, sbRacket: 0, sbFree: 0, saRacket: 0, saFree: 0 };   // scalars of the last fitInto
  /* reach of one arm, metres: (upperArm + forearm + gripFromWrist) x bodyOf(id) x H x MARGIN */
  function reachOf(id, H) {
    if (!(H > 0)) throw new RacketReachError("NO_H", "RacketReach.reachOf: H (drawn height, m) is required; no default");
    const B = SC.bodyOf(id);
    return MARGIN * (B.upperArm + B.forearm + SC.EST.gripFromWrist) * H;
  }
  // projection of z onto the ball |x - c| <= r, written into o (no allocation)
  function projBall(o, z, c) { const r = W.rr, dx = z.x - c.x, dy = z.y - c.y, dz = z.z - c.z, d = (dx * dx + dy * dy + dz * dz) ** 0.5;
    if (d <= r) { o.x = z.x; o.y = z.y; o.z = z.z; } else { const k = r / d; o.x = c.x + dx * k; o.y = c.y + dy * k; o.z = c.z + dz * k; } return o; }
  const W = { c1: { x: 0, y: 0, z: 0 }, c2: { x: 0, y: 0, z: 0 }, x: { x: 0, y: 0, z: 0 }, y: { x: 0, y: 0, z: 0 }, p: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0 },
             a: { x: 0, y: 0, z: 0 }, b: { x: 0, y: 0, z: 0 }, rr: 0 };   // rr: this call's ball radius (a field, not an argument: no boxed double crosses a call)
  /* fitInto(o, tOut) -> tOut {x,y,z}: the racket's translation t, m (written into the caller's tOut; nothing allocated).
     o: id, H, shoulderR / shoulderF (world, the rig's racket and free shoulders), grip (world, racket-hand target),
        hasFree (boolean: the free hand is on the racket; when undefined, !!o.free), free (world, free-hand target on the racket).
     The scalars of this call (shortBefore / shortAfter, feasible, reach) are in RacketReach.last until the next call. */
  function fitInto(o, tOut) {
    if (!o || typeof o.id !== "string" || !o.id) throw new RacketReachError("NO_ID", "RacketReach.fit: o.id (the pro) is required; no default body");
    if (!isV(o.shoulderR) || !isV(o.grip)) throw new RacketReachError("NO_POINT", "RacketReach.fit: shoulderR and grip are required");
    const r = reachOf(o.id, o.H), two = o.hasFree === undefined ? !!o.free : !!o.hasFree, SRh = o.shoulderR, G = o.grip, FF = o.free, SF = o.shoulderF;
    if (two && (!isV(SF) || !isV(FF))) throw new RacketReachError("NO_POINT", "RacketReach.fit: shoulderF and free are required when the free hand is on the racket");
    const dR = d3(G.x, G.y, G.z, SRh.x, SRh.y, SRh.z) - r, dF = two ? d3(FF.x, FF.y, FF.z, SF.x, SF.y, SF.z) - r : 0, sbR = dR > 0 ? dR : 0, sbF = dF > 0 ? dF : 0;
    L.reach = r; L.feasible = true; L.sbRacket = sbR; L.sbFree = sbF; L.saRacket = sbR; L.saFree = sbF;
    tOut.x = 0; tOut.y = 0; tOut.z = 0;
    if (sbR <= 0 && sbF <= 0) return tOut;
    // t-space: ball 1 = { t : |grip + t - shoulderR| <= r }, centre c1 = shoulderR - grip; ball 2 likewise for the free hand
    const c1 = W.c1, c2 = W.c2, rr = r * (1 - 1e-9); W.rr = rr;
    c1.x = SRh.x - G.x; c1.y = SRh.y - G.y; c1.z = SRh.z - G.z;
    if (!two) { projBall(tOut, ZERO, c1); }
    else {
      c2.x = SF.x - FF.x; c2.y = SF.y - FF.y; c2.z = SF.z - FF.z;
      if (d3(c1.x, c1.y, c1.z, c2.x, c2.y, c2.z) > 2 * rr) { L.feasible = false; projBall(tOut, ZERO, c1); }   // cannot hold both: keep the racket hand
      else {
        const x = W.x, y = W.y, p = W.p, q = W.q, a = W.a, b = W.b;   // Dykstra: projection of 0 onto ball1 ∩ ball2
        x.x = x.y = x.z = 0; p.x = p.y = p.z = 0; q.x = q.y = q.z = 0;
        for (let k = 0; k < ITER; k++) {
          a.x = x.x + p.x; a.y = x.y + p.y; a.z = x.z + p.z; projBall(y, a, c1); p.x = a.x - y.x; p.y = a.y - y.y; p.z = a.z - y.z;
          b.x = y.x + q.x; b.y = y.y + q.y; b.z = y.z + q.z; const px = x.x, py = x.y, pz = x.z; projBall(x, b, c2); q.x = b.x - x.x; q.y = b.y - x.y; q.z = b.z - x.z;
          const mx = x.x - px, my = x.y - py, mz = x.z - pz, cx = x.x - c1.x, cy = x.y - c1.y, cz = x.z - c1.z;
          if (mx * mx + my * my + mz * mz < EPS * EPS && cx * cx + cy * cy + cz * cz <= r * r) break;   // (squared: no sqrt, no call)
        }
        // the last step lands in ball 2; make sure it is in ball 1 too (one more exact projection pair if needed)
        { const cx = x.x - c1.x, cy = x.y - c1.y, cz = x.z - c1.z; if (cx * cx + cy * cy + cz * cz > r * r) projBall(x, x, c1); }
        tOut.x = x.x; tOut.y = x.y; tOut.z = x.z;
      }
    }
    const aR = d3(G.x + tOut.x, G.y + tOut.y, G.z + tOut.z, SRh.x, SRh.y, SRh.z) - r; L.saRacket = aR > 0 ? aR : 0;
    if (two) { const aF = d3(FF.x + tOut.x, FF.y + tOut.y, FF.z + tOut.z, SF.x, SF.y, SF.z) - r; L.saFree = aF > 0 ? aF : 0; }
    return tOut;
  }
  /* fit(o) -> { t, shortBefore: {racket, free}, shortAfter: {racket, free}, feasible, reach }: fitInto() with fresh result objects
     (tests and tools; the game loop calls fitInto). */
  function fit(o) {
    const t = fitInto(o, { x: 0, y: 0, z: 0 });
    return { t, shortBefore: { racket: L.sbRacket, free: L.sbFree }, shortAfter: { racket: L.saRacket, free: L.saFree }, feasible: L.feasible, reach: L.reach };
  }
  /* spriteShoulders(o, out) -> out { R: {x,y,z}, F: {x,y,z} }: the racket and free shoulders the match sprite's rig puts there for these
     inputs, WITHOUT solving the rig (no second SpriteRig.solve). r2: the guard's shoulders follow the body's lean, turn (yaw), bend,
     crouch, tilt and hop, as src/body/sprite-rig.js solve() builds them for the sprite (its lines "the sprite's own targets": pelvis
     0.3 x lean x H to the side, never higher than both legs reach, the trunk tipped by bend along the chest's forward and by
     0.7 x lean x H along its right, shoulders SHOULDER_HALF x SPRITE_W x build x H either side of the middle, tilt, hop). This is
     a re-statement of the Engineer's formula (sprite-rig.js owns it): tests/racket-reach.test.mjs checks it equals the rig's own
     drawn shoulders (fw = 0) to 1e-9 m on every held running state, so a change in the rig shows up as a red test here.
     o: id, H, build, x, y, R, RH, A (Anim frame: lean, crouch, bob, bend, feet[2] {dx, dy, lift}), crouchX, tilt, yawT, yawH, hop. */
  const U = { x: 0, y: 0, z: 1 };
  const fT = { x: 0, y: 0, z: 0 }, eT = { x: 0, y: 0, z: 0 }, eH = { x: 0, y: 0, z: 0 };   // module-level scratch (no per-call objects)
  function spriteShoulders(o, out) {
    const SR = root.SpriteRig;
    if (!SR || !SR.yawAngle) throw new RacketReachError("NO_RIG", "RacketReach.spriteShoulders: src/body/sprite-rig.js (SpriteRig) must load first");
    if (!(o.H > 0) || !(o.build > 0) || !o.A) throw new RacketReachError("NO_INPUT", "RacketReach.spriteShoulders: H, build and A (the run-cycle frame) are required");
    const B = SC.bodyOf(o.id), H = o.H, A = o.A, R = o.R, RH = o.RH, Wd = SR.SPRITE_W * o.build * H, lean = A.lean || 0;
    const thigh = B.thigh * H, shank = B.shank * H, trunk = B.trunk * H, ankZ = B.ankleZ * H;
    // SR.yawAngle(y) = sign(y) x acos(clamp(1 - 0.36 |y|, -1, 1)): its cos is that clamp c, its sin is sign(y) x sqrt(1 - c^2) (tests/racket-reach.test.mjs checks both against SR.yawAngle)
    const yT = o.yawT || 0, yH = o.yawH || 0, qT = 1 - 0.36 * (yT < 0 ? -yT : yT), qH = 1 - 0.36 * (yH < 0 ? -yH : yH);
    const cT = qT < -1 ? -1 : qT > 1 ? 1 : qT, cH = qH < -1 ? -1 : qH > 1 ? 1 : qH;
    const sT = (yT > 0 ? 1 : yT < 0 ? -1 : 0) * (1 - cT * cT) ** 0.5, sH = (yH > 0 ? 1 : yH < 0 ? -1 : 0) * (1 - cH * cH) ** 0.5;
    fT.x = sT; fT.y = R * cT; eT.x = cT; eT.y = -R * sT; eH.x = cH; eH.y = -R * sH;   // z stays 0
    const drop = (A.crouch || 0) + (o.crouchX || 0) - (A.bob || 0);
    let pz = B.hipZ * H - drop * H;
    for (let k = 0; k < 2; k++) {
      const f = A.feet[k], ax = o.x + f.dx * Wd + 0.1 * lean * H, ay = o.y + (f.dy || 0) * H, az = ankZ + (f.lift || 0) * H, sg = (k ? 1 : -1) * SR.HIP_HALF * Wd;
      const Lm = (thigh + shank) * 0.995, ddx = o.x + 0.3 * lean * H + eH.x * sg - ax, ddy = o.y + eH.y * sg - ay, dxy = (ddx * ddx + ddy * ddy) ** 0.5;
      if (dxy < Lm) { const zz = az + (Lm * Lm - dxy * dxy) ** 0.5; if (zz < pz) pz = zz; }
    }
    const cq = (trunk - (A.bend || 0) * H) / trunk, ct = cq < 0.3 ? 0.3 : cq > 1 ? 1 : cq, st = (1 - ct * ct) ** 0.5, lk = 0.7 * lean * H / trunk;
    let sx = U.x * ct + fT.x * st + eT.x * lk, sy = U.y * ct + fT.y * st + eT.y * lk, sz = U.z * ct + fT.z * st + eT.z * lk;
    const sl = (sx * sx + sy * sy + sz * sz) ** 0.5; if (sl > 1e-9) { sx /= sl; sy /= sl; sz /= sl; } else { sx = 0; sy = 0; sz = 1; }
    const mx = o.x + 0.3 * lean * H + sx * trunk, my = o.y + sy * trunk, mz = pz + sz * trunk;
    const de = eT.x * sx + eT.y * sy + eT.z * sz;
    let ex = eT.x - sx * de, ey = eT.y - sy * de, ez = eT.z - sz * de; const el = (ex * ex + ey * ey + ez * ez) ** 0.5;
    if (el > 1e-9) { ex /= el; ey /= el; ez /= el; } else { ex = eT.x; ey = eT.y; ez = eT.z; }
    const hs = SR.SHOULDER_HALF * Wd, tilt = (o.tilt || 0) * H, hop = o.hop || 0;
    out.R.x = mx + ex * RH * hs; out.R.y = my + ey * RH * hs; out.R.z = mz + ez * RH * hs - tilt + hop;
    out.F.x = mx - ex * RH * hs; out.F.y = my - ey * RH * hs; out.F.z = mz - ez * RH * hs + tilt + hop;
    return out;
  }
  const RR = { API, VERSION, MARGIN, fit, fitInto, last: L, reachOf, spriteShoulders, RacketReachError };
  if (typeof module === "object" && module.exports) module.exports = RR;
  root.RacketReach = RR;
})(typeof window !== "undefined" ? window : globalThis);
