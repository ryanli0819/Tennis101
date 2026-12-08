/* src/body/sprite-rig.js — THE MATCH SPRITE'S BONES (HQ-20261207-001.PM.6). Owner: body-motion-engineer.
   drawPlayer (index.html) used to place the sprite's hip, knee, foot, shoulder, elbow and head as fractions of the drawn
   height straight on SCREEN (hip at 0.5 h, shoulders 0.36 h above it, knee at the hip-foot midpoint, elbow at the
   shoulder-hand midpoint, head 0.115 h): no bone had a length, so a stride or a reach stretched the thigh and the forearm
   and the blend toward the stroke chain mixed two figures point by point on screen.
   Now the sprite is ONE 3D figure in court metres, built from THIS pro's bones and projected like everything else:
     - bone fractions: StrokeChain.bodyOf(id) (src/body/stroke-chain.js) = the runtime skeleton (src/body/skeleton.js,
       segment overrides step, table r4): trunk 0.288, thigh 0.245, shank 0.246, upperArm 0.186 H (SOURCED, Winter 2009
       Fig 4.1), headNeck 0.0906 H (ESTIMATED), forearm and foot per pro (MEASURED ratio x ESTIMATED scale k), ankle level
       0.039 H (SOURCED). The grip sits gripFromWrist 0.045 H past the wrist (ESTIMATED, StrokeChain.EST). Head top = 1.0 H.
     - x H: the H the caller passes (the match passes visHeight, the same H the stroke chain gets, so sprite and chain
       are one size).
     - knees and elbows by two-bone IK with exact lengths (knee 0-137, elbow 0-145 deg, StrokeChain.LIM from
       datasets/anatomy/joints.json); the knee always points along the hips' forward (it can only fold forward), a target out
       of reach is pulled in along its own line. The trunk is pelvis -> shoulder-middle at exactly trunk x H.
     - the run cycle's frame (src/animation/run-cycle.js, fractions of the sprite's height/width) only sets TARGETS: where the
       feet are, how low the pelvis is, how far the chest tips; bones never stretch to meet them.
     - the stroke chain (strokeFK) is blended in 3D: end points and poles are mixed, then the same IK re-solves the limbs, so
       a half-blended body is as rigid as either end.
   Kept generic (GAME-DESIGN, not segments, labelled where used): sprite body width 0.30 x build x H (the jersey's width),
   shoulder half-width 0.5 of it, hip half-width 0.2 of it (shoulder width stays at main's value, Kyle Dec 8 2026).
   No fallback body: a missing id, H or bone throws (StrokeChain.bodyOf throws NO_ID / NO_BODY / MISSING_KEY).
   Works in the browser (window.SpriteRig) and in node (module.exports). */
(function (root) {
  const API = 1, VERSION = "0.1.0";
  const SC = root.StrokeChain || (typeof require === "function" ? (require("./stroke-chain.js"), root.StrokeChain) : null);
  if (!SC || !SC.bodyOf) throw new Error("sprite-rig.js: src/body/stroke-chain.js (StrokeChain.bodyOf) must load first");
  class SpriteRigError extends Error { constructor(code, msg) { super(msg); this.name = "SpriteRigError"; this.code = code; } }
  const SPRITE_W = 0.30, SHOULDER_HALF = 0.5, HIP_HALF = 0.2;          // GAME-DESIGN (index.html drawPlayer's w = h x 0.30 x build)
  const FOOT_PITCH_MAX = 60 * Math.PI / 180;                            // GAME-DESIGN: a heel kick seen from behind tips the foot up to 60 deg

  const v = (x, y, z) => ({ x, y, z });
  const add = (a, b) => v(a.x + b.x, a.y + b.y, a.z + b.z), sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z);
  const mul = (a, s) => v(a.x * s, a.y * s, a.z * s), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const len = a => Math.hypot(a.x, a.y, a.z), norm = (a, fb) => { const l = len(a); return l > 1e-9 ? mul(a, 1 / l) : (fb || v(0, 0, 1)); };
  const mix = (a, b, w) => (w <= 0 ? a : w >= 1 ? b : v(a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w, a.z + (b.z - a.z) * w));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const UP = v(0, 0, 1);

  /* two-bone IK, exact lengths: A root, T target, pole = where the middle joint points. Returns { mid, end, short } with
     |mid - A| = L1 and |end - mid| = L2 exactly; a target farther than L1 + L2 (or nearer than the flexion limit allows)
     is moved along its own line. */
  function ik(A, T, L1, L2, pole, maxFlexDeg, pole2, fold) {   // fold (legs): the middle joint may only sit on the + side of fold
    const d = sub(T, A), dist = len(d), dn = dist > 1e-9 ? mul(d, 1 / dist) : v(0, 0, -1);
    const inner = (180 - maxFlexDeg) * Math.PI / 180;
    const maxR = (L1 + L2) * 0.999, minR = Math.sqrt(L1 * L1 + L2 * L2 - 2 * L1 * L2 * Math.cos(inner)) + 1e-4;
    const r = clamp(dist, minR, maxR), end = add(A, mul(dn, r));
    const off = q => sub(q, mul(dn, dot(q, dn)));
    let p = off(pole); if (len(p) < 1e-4 && pole2) p = off(pole2); if (len(p) < 1e-4) p = off(v(1, 0, 0)); p = norm(p);
    if (fold) { const fp = off(fold), fl = len(fp);       // a knee folds forward only: drop any backward part of the pole (a foot far behind him)
      if (fl > 1e-4) { const fn = mul(fp, 1 / fl), b = dot(p, fn); if (b < 0) { p = sub(p, mul(fn, b)); p = len(p) < 1e-4 ? fn : norm(p); } } }
    const ca = clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const mid = add(A, add(mul(dn, L1 * ca), mul(p, L1 * sa)));
    return { mid, end, short: Math.max(0, dist - maxR), pushed: Math.max(0, minR - dist) };
  }
  // yaw -1..1 (screen sense, + = toward screen right) -> angle whose cosine is the jersey's narrowing tw = 1 - 0.36 |yaw| (drawPlayer)
  const yawAngle = yaw => Math.sign(yaw) * Math.acos(clamp(1 - 0.36 * Math.abs(yaw), -1, 1));
  // forward and screen-right of a body turned by angle a; R = +1 near end (faces +y, away from the camera), -1 far end
  const fwdOf = (a, R) => v(Math.sin(a), R * Math.cos(a), 0), rightOf = (a, R) => v(Math.cos(a), -R * Math.sin(a), 0);

  /* solve(o) -> world joints (court metres). o:
       id, H (m), build (drawPlayer buildWidth), x, y (feet centre on court), R (+1 near / -1 far), RH (screen side of the racket arm),
       A: run-cycle frame { bob, lean, crouch, bend, feet[2]{dx,dy,lift,sole}, knees[2]{dx,dy}, arms[2] }, kind of drop extras:
       crouchX (racketPose crouch), tilt (racketPose tilt, H fractions), yawT / yawH (-1..1 thorax / hips), hop (m),
       grip (world, the racket hand target), free: { mode: "two" | "throat" | "swing", point (world, for two/throat), dir, up, arm },
       fk (strokeFK result or null), fw (chain weight), legW (chain weight of the legs).
     Legs are indexed by SCREEN side k (0 = screen left, 1 = screen right), as drawPlayer draws them. */
  function solve(o) {
    if (!o || typeof o.id !== "string" || !o.id) throw new SpriteRigError("NO_ID", "SpriteRig.solve: o.id (the pro) is required; no default body");
    if (!(o.H > 0)) throw new SpriteRigError("NO_H", "SpriteRig.solve: o.H is required; no default height");
    if (!(o.build > 0)) throw new SpriteRigError("NO_BUILD", "SpriteRig.solve: o.build is required");
    const B = SC.bodyOf(o.id), H = o.H, A = o.A, R = o.R, RH = o.RH;
    if (!(B.headNeck > 0)) throw new SpriteRigError("MISSING_KEY", "SpriteRig: " + o.id + " has no headNeck fraction");
    const Wd = SPRITE_W * o.build * H, fw = clamp(o.fw || 0, 0, 1), legW = clamp(o.legW || 0, 0, 1), fk = fw > 0 || legW > 0 ? o.fk : null;
    const thigh = B.thigh * H, shank = B.shank * H, trunk = B.trunk * H, upper = B.upperArm * H, fore = B.forearm * H, footL = B.foot * H;
    const grip = SC.EST.gripFromWrist * H, ankZ = B.ankleZ * H, lean = A.lean || 0;
    const aT = yawAngle(o.yawT || 0), aH = yawAngle(o.yawH || 0), fT = fwdOf(aT, R), eT = rightOf(aT, R), fH = fwdOf(aH, R), eH = rightOf(aH, R);
    const drop = (A.crouch || 0) + (o.crouchX || 0) - (A.bob || 0);
    // ---- the sprite's own targets ----
    const ankS = [0, 1].map(k => { const f = A.feet[k]; return v(o.x + f.dx * Wd + 0.1 * lean * H, o.y + (f.dy || 0) * H, ankZ + (f.lift || 0) * H); });
    const hipOffS = [0, 1].map(k => mul(eH, (k ? 1 : -1) * HIP_HALF * Wd));
    let pz = B.hipZ * H - drop * H;
    for (let k = 0; k < 2; k++) {                           // never higher than both legs reach (feet stay where the cycle put them)
      const hp = v(o.x + 0.3 * lean * H + hipOffS[k].x, o.y + hipOffS[k].y, 0), an = ankS[k], Lm = (thigh + shank) * 0.995;
      const dxy = Math.hypot(hp.x - an.x, hp.y - an.y); if (dxy < Lm) pz = Math.min(pz, an.z + Math.sqrt(Lm * Lm - dxy * dxy));
    }
    const pelS = v(o.x + 0.3 * lean * H, o.y, pz);
    const ct = clamp((trunk - (A.bend || 0) * H) / trunk, 0.3, 1), st = Math.sqrt(1 - ct * ct);   // bend: the chest tips forward, trunk length kept
    const spineS = norm(add(add(mul(UP, ct), mul(fT, st)), mul(eT, 0.7 * lean * H / trunk)));
    const smS = add(pelS, mul(spineS, trunk));
    const eS = norm(sub(eT, mul(spineS, dot(eT, spineS))), eT), shHalf = SHOULDER_HALF * Wd, tilt = (o.tilt || 0) * H;
    const shRS = add(add(smS, mul(eS, RH * shHalf)), v(0, 0, -tilt)), shFS = add(add(smS, mul(eS, -RH * shHalf)), v(0, 0, tilt));
    // free hand (sprite): two hands on the handle, a hand on the throat, or the arm swinging with the legs (GAME-DESIGN offsets, H / width units)
    const fr = o.free || { mode: "swing", dir: 0, up: 0, arm: 0 };
    let freeS;
    if (fr.mode === "two" || fr.mode === "throat") freeS = fr.point;
    else { const a = fr.arm || 0, sd = fr.dir || 0, su = fr.up || 0;
      freeS = add(shFS, v((-RH * 0.25 * (1 - 0.36 * Math.abs(o.yawT || 0)) + sd * a * 0.55) * Wd, su * a * 0.12 * H, -(0.28 + 0.05 * a - 0.04 * Math.abs(sd * a)) * H)); }
    // ---- blend with the stroke chain in 3D (end points, offsets and poles), then re-solve ----
    const J = fk ? fk.J : null, rA = fk ? fk.racketArm : null, fA = fk ? fk.freeArm : null;
    const pel = J ? mix(pelS, J.pelvis, fw) : pelS;
    const spine = norm(sub(J ? mix(smS, J.shoulderMid, fw) : smS, pel), UP), sm = add(pel, mul(spine, trunk));
    const shR = add(sm, J ? mix(sub(shRS, smS), sub(J["shoulder" + rA], J.shoulderMid), fw) : sub(shRS, smS));
    const shF = add(sm, J ? mix(sub(shFS, smS), sub(J["shoulder" + fA], J.shoulderMid), fw) : sub(shFS, smS));
    const nm = k => ((k ? 1 : -1) * R > 0 ? "R" : "L");    // screen side k -> his anatomical side
    const hip = [0, 1].map(k => add(pel, J ? mix(hipOffS[k], sub(J["hip" + nm(k)], J.pelvis), fw) : hipOffS[k]));
    const knee = [], ankle = [], toe = [], sole = []; let legShort = 0;
    for (let k = 0; k < 2; k++) {
      const kn = (A.knees && A.knees[k]) || { dx: 0, dy: 0 };
      const poleS = norm(add(fH, v(kn.dx * 0.5, kn.dy || 0, 0)), fH);   // extra knee drive (run cycle: widths, + screen right / heights, + farther = +y)
      const n = nm(k), tgt = J && legW > 0 ? mix(ankS[k], J["ankle" + n], legW) : ankS[k];
      const poleC = J && legW > 0 ? norm(sub(J["knee" + n], mul(add(J["hip" + n], J["ankle" + n]), 0.5)), fH) : poleS;
      const L = ik(hip[k], tgt, thigh, shank, norm(mix(poleS, poleC, legW), fH), SC.LIM.kneeMax, fH, fH);
      knee.push(L.mid); ankle.push(L.end); legShort = Math.max(legShort, L.short);
      const f = A.feet[k], ph = (f.sole || 0) * FOOT_PITCH_MAX;
      const dS = norm(add(mul(fH, Math.cos(ph)), v(0, 0, Math.sin(ph))), fH);
      const dC = J && legW > 0 && J["toe" + n] ? norm(sub(J["toe" + n], J["ankle" + n]), fH) : dS;
      toe.push(add(L.end, mul(norm(mix(dS, dC, legW), fH), footL)));
      sole.push(v(L.end.x, L.end.y, Math.max(0, L.end.z - ankZ)));
    }
    // arms: shoulder -> elbow -> wrist (exact upperArm, forearm); the grip sits gripFromWrist past the wrist along the forearm
    const armIK = (sh, T, out, el) => {
      const poleS = norm(add(add(mul(eS, out), mul(fT, -0.35)), v(0, 0, -0.35)), eS);
      const poleC = el ? norm(sub(el.mid, mul(add(el.sh, el.hand), 0.5)), poleS) : poleS;
      const S = ik(sh, T, upper, fore + grip, el ? norm(mix(poleS, poleC, fw), poleS) : poleS, SC.LIM.elbowMax, v(0, 0, -1));
      const dn = norm(sub(S.end, S.mid), v(0, 0, -1));
      return { sh, el: S.mid, wr: add(S.mid, mul(dn, fore)), hand: S.end, short: S.short };
    };
    const tR = J ? mix(o.grip, J["hand" + rA], fw) : o.grip, tF = J ? mix(freeS, J["hand" + fA], fw) : freeS;
    const elR = J ? { mid: J["elbow" + rA], sh: J["shoulder" + rA], hand: J["hand" + rA] } : null, elF = J ? { mid: J["elbow" + fA], sh: J["shoulder" + fA], hand: J["hand" + fA] } : null;
    const armR = armIK(shR, tR, RH, elR), armF = armIK(shF, tF, -RH, elF);
    // head: the neck rises from the shoulder middle (upright for the sprite, along the chain's spine as it blends in)
    const dN = norm(J ? mix(UP, spine, fw) : UP, UP), nose = add(sm, mul(dN, B.headNeck * H)), headTop = add(sm, mul(dN, (1 - B.shoulderZ) * H));
    const hop = o.hop || 0, lift = p => (hop ? v(p.x, p.y, p.z + hop) : p);
    const out = { id: o.id, H, pelvis: lift(pel), shoulderMid: lift(sm), hip: hip.map(lift), knee: knee.map(lift), ankle: ankle.map(lift), toe: toe.map(lift), sole: sole.map(lift),
      racket: { shoulder: lift(armR.sh), elbow: lift(armR.el), wrist: lift(armR.wr), hand: lift(armR.hand) },
      free: { shoulder: lift(armF.sh), elbow: lift(armF.el), wrist: lift(armF.wr), hand: lift(armF.hand) },
      nose: lift(nose), headTop: lift(headTop), racketShift: v(armR.hand.x - o.grip.x, armR.hand.y - o.grip.y, armR.hand.z + hop - o.grip.z),
      short: { leg: legShort, racketArm: armR.short, freeArm: armF.short }, fw, legW, fwdH: fH };
    SR.last[o.tag != null ? o.tag : o.id] = out;
    return out;
  }
  /* bones of a solved figure, metres (for tests and the error sweep) */
  function boneLengths(r) {
    const d = (a, b) => len(sub(a, b)), o = {};
    for (let k = 0; k < 2; k++) { const s = k ? "screenR" : "screenL"; o[s + "Thigh"] = d(r.hip[k], r.knee[k]); o[s + "Shank"] = d(r.knee[k], r.ankle[k]); o[s + "Foot"] = d(r.ankle[k], r.toe[k]); }
    o.trunk = d(r.pelvis, r.shoulderMid); o.headNeck = d(r.shoulderMid, r.nose);
    o.racketUpperArm = d(r.racket.shoulder, r.racket.elbow); o.racketForearm = d(r.racket.elbow, r.racket.wrist);
    o.freeUpperArm = d(r.free.shoulder, r.free.elbow); o.freeForearm = d(r.free.elbow, r.free.wrist);
    return o;
  }
  const SR = { API, VERSION, solve, boneLengths, ik, yawAngle, SpriteRigError, SPRITE_W, SHOULDER_HALF, HIP_HALF, last: {} };
  if (typeof module === "object" && module.exports) module.exports = SR;
  root.SpriteRig = SR;
})(typeof window !== "undefined" ? window : globalThis);
