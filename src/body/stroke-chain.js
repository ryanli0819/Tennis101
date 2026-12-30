/* STROKE CHAIN — the whole body through a groundstroke, smash or lob (Ryan, Dec 5: "when they hit a forehand, we can see
   an entire chest, hip, lower body rotation ... it doesn't glitch ... twisting your legs and then twisting your hips and
   then leading to twisting your chest, and the wrist pronation ... compacted into a really small amount of time").

   NO GLITCH BY CONSTRUCTION. The pose is never a set of free points. It is joint ANGLES (pelvis yaw, thorax yaw/lean/tilt,
   leg drive) plus a few end targets (feet, racket hand, free hand). Forward kinematics builds the trunk from the pelvis.
   Two-bone IK places each knee and elbow on a smooth pole. Every bone therefore keeps its length in every frame.
   - Keyframes are joined by Catmull-Rom (C1: no corners), and two strokes blend by mixing their angles, never their points.
   - Joint limits are hard clamps (datasets/anatomy/joints.json): thorax vs pelvis axial ±30°; pelvis vs feet ±45° (feet
     pivot); knee 0–137°; elbow 0–145°. A target out of reach is pulled in along its own line, never snapped.
   - tests: src/body/test/stroke-chain.test.html (bone lengths, limits, frame-to-frame jumps, racket never through the body).

   LOCAL FRAME (a right-hander; a left-hander is the exact mirror): X = his right, Y = forward (toward the net), Z = up. Metres.
   Time tau = seconds from contact (− before, + after).

   SOURCES AND LABELS
   - Segment lengths: Drillis & Contini fractions of stature in Winter, "Biomechanics and Motor Control of Human Movement",
     Fig. 4.1 (SOURCED; the repo already uses this figure in src/body/skeleton.js). Shoulder and hip joint spacing are
     ESTIMATED (0.24 H, 0.19 H).
   - Timing MEASURED from film (datasets/anatomy/movements/STROKES-REPORT.md, 60 fps, ±0.03 s):
     - forehand: unit turn done −0.52…−0.27 s, racket drop −0.10 s, finish over the far shoulder +0.08…+0.15 s,
       free arm points at the ball from −0.2 s and folds into the chest at contact, open/semi-open stance;
     - two-handed backhand: turn done −0.70…−0.59 s, drop −0.10…−0.08 s, finish +0.09…+0.16 s;
     - one-handed backhand: turn held to −0.15 s, drop −0.07 s, arms fly apart at +0.06 s and hold ~0.5 s;
     - slice: clock 11 → contact 8/7.5 → finish 5 low (Alcaraz) or 3.5 (Federer), across the body; free arm flies back.
   - ORDER of the chain (legs → hips → chest → arm → wrist/forearm pronation, each peaking a little after the one below):
     the proximal-to-distal kinetic chain. The order is the principle; the gaps between the peaks (~30–60 ms) are ESTIMATED.
     The film could not separate hips from shoulders at 60 fps.
   - Every angle not listed above is GAME-DESIGN, set so the chain reads and stays inside the limits. */
(function (root) {
  const D2R = Math.PI / 180;
  /* Body levels and the upper arm come from THE segment overrides step (src/body/segment-table.js, table r4 sha256 aed9d570...,
     HQ-20261207-001.PM.3 option B): kneeZ = ankleZ + shank, hipZ = kneeZ + thigh, shoulderZ = hipZ + trunk (SOURCED Winter 2009 Fig 4.1),
     upperArm 0.186 H (SOURCED). No literal fallback: without BodySegments this file throws. forearm, hand, foot, ankleZ: SOURCED (Winter Fig 4.1), unchanged. */
  const SEGT = root.BodySegments || (typeof require === "function" ? require("./segment-table.js") : null);
  if (!SEGT || !SEGT.STROKE) throw new Error("stroke-chain.js: src/body/segment-table.js (BodySegments) must load first");
  const W = { shoulderZ: SEGT.STROKE.shoulderZ, hipZ: SEGT.STROKE.hipZ, kneeZ: SEGT.STROKE.kneeZ, ankleZ: SEGT.STROKE.ankleZ, upperArm: SEGT.STROKE.upperArm, forearm: 0.146, hand: 0.108, foot: 0.152 };
  /* PER-PRO BONES (HQ-20261207-001.PM.3 r2, Racket Coach finding 1). Until r2 every pro swung with the same Winter fractions above
     (W x H), so the per-pro skeleton never reached the stroke: upperArm, trunk, thigh and shank were already the table's values and
     forearm 0.146 / foot 0.152 were the same for all 22. Now pose() takes opt.id and uses THAT pro's bone fractions, read from the
     one runtime skeleton (skeleton.js resolveSkeleton, the segment overrides step): fraction = L[bone] / heightM, applied to the
     H the caller passes (the match passes visHeight, so the body and the sprite stay one size). Bones: upperArm, forearm, trunk,
     thigh, shank (levels: kneeZ = ankleZ + shank, hipZ = kneeZ + thigh, shoulderZ = hipZ + trunk), foot (ankle -> toe landmark).
     Built once per pro on its first use and frozen (reading it allocates nothing); a missing pro or bone throws; no fallback to W.
     Kept generic (labelled): ankleZ 0.039 H (SOURCED), shoulder 0.24 H and hip 0.19 H spacing, grip 0.045 H from the wrist (ESTIMATED;
     shoulder width stays at main's value, Kyle Dec 8 2026). */
  const BODY_KEYS = Object.freeze(["upperArm", "forearm", "trunk", "thigh", "shank", "foot"]);
  const BODIES = Object.create(null);
  class StrokeChainError extends Error { constructor(code, msg) { super(msg); this.name = "StrokeChainError"; this.code = code; } }
  function skeletonOfPro(id) {
    const BS = root.BodySkeleton || (typeof require === "function" ? require("./skeleton.js") : null);
    if (!BS) throw new StrokeChainError("NO_SKELETON", "stroke-chain.js: src/body/skeleton.js (BodySkeleton) must load first");
    const sk = BS.skeletonFor(id); if (sk) return sk;
    const GP = root.GalleryPose || (typeof require === "function" ? require("./gallery-pose.js") : null);
    if (GP && GP.registeredIds().indexOf(id) >= 0) return GP.skeletonOf(id);
    throw new StrokeChainError("NO_BODY", "stroke-chain.js: no skeleton for pro " + JSON.stringify(id) + " (neither skeleton.js SKELETONS nor the GalleryPose registry); no fallback");
  }
  function bodyOf(id) {
    const hit = BODIES[id]; if (hit) return hit;
    if (typeof id !== "string" || !id) throw new StrokeChainError("NO_ID", "StrokeChain.pose: opt.id (the pro) is required; no default body");
    const sk = skeletonOfPro(id), H = sk.heightM;
    if (!(H > 0)) throw new StrokeChainError("BAD_BODY", "stroke-chain.js: " + id + " has no heightM");
    const f = {};
    for (const k of BODY_KEYS) { const x = sk.L[k] / H; if (!(x > 0 && x < 1)) throw new StrokeChainError("MISSING_KEY", "stroke-chain.js: " + id + " bone " + k + " missing or out of range (" + sk.L[k] + ")"); f[k] = x; }
    f.ankleZ = W.ankleZ; f.kneeZ = f.ankleZ + f.shank; f.hipZ = f.kneeZ + f.thigh; f.shoulderZ = f.hipZ + f.trunk; f.id = id; f.heightM = H;
    // headNeck: the table's VERTICAL shoulder-level -> nose fraction (ESTIMATED, segment-ratios.json r4), for the match sprite's head (src/body/sprite-rig.js, HQ-20261207-001.PM.6); not a bone of the chain
    f.headNeck = SEGT.fractionsOf(id).headNeck;
    return (BODIES[id] = Object.freeze(f));
  }
  const EST = { shoulderW: 0.24, hipW: 0.19, gripFromWrist: 0.045 };                                                                    // ESTIMATED
  const LIM = { sep: 30, pelvisFeet: 45, kneeMax: 137, elbowMax: 145 };                                                                // joints.json (thorax axial ±30 SOURCED; pelvis ±45 ESTIMATED)

  /* ---------- small vector kit ---------- */
  const v = (x, y, z) => ({ x, y, z });
  const add = (a, b) => v(a.x + b.x, a.y + b.y, a.z + b.z), sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z);
  const mul = (a, s) => v(a.x * s, a.y * s, a.z * s), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const len = a => Math.hypot(a.x, a.y, a.z), norm = a => { const l = len(a) || 1; return mul(a, 1 / l); };
  const cross = (a, b) => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const fwdOf = deg => v(Math.sin(deg * D2R), Math.cos(deg * D2R), 0);     // yaw 0 = facing the net (+Y), + = turned to his right
  const rightOf = deg => v(Math.cos(deg * D2R), -Math.sin(deg * D2R), 0);

  /* ---------- keyframes ----------
     pY pelvis yaw, tY thorax yaw (deg, + = turned toward his right side), lean (trunk forward flexion, deg), tilt (lateral
     flexion, deg, + = racket shoulder lower), drop (pelvis lowered, fraction of H), sx/sy (pelvis shift, m: weight transfer),
     fL/fR feet {x, y, yaw (deg), heel (0..1 heel up)}, hand: racket-hand grip {x, y, z}; zf = how much hand.z follows the
     contact height (1 near contact), u racket direction, n face normal, free: free hand target, thr 0..1 free hand on the
     racket throat, two 0..1 free hand on the handle (two-handed backhand), pR/pF elbow poles in the THORAX frame. */
  const READY = { pY: 0, tY: 0, lean: 12, tilt: 0, drop: 0.035, sx: 0, sy: 0,
    fL: { x: -0.25, y: 0, yaw: -8, heel: 0, lift: 0 }, fR: { x: 0.25, y: 0, yaw: 8, heel: 0, lift: 0 }, rx: 0, jump: 0,
    hand: { x: 0.10, y: 0.36, z: 1.00 }, zf: 0, u: v(0.12, 0.58, 0.80), n: v(0.98, 0, -0.1),
    free: { x: 0, y: 0.42, z: 1.12 }, thr: 1, two: 0, pR: v(0.7, -0.35, -0.6), pF: v(-0.7, -0.35, -0.6) };
  /* lift (m at 1.85 m, scaled): a foot OFF the ground (the power drive's small airborne turn); 0 on every older key.
     rx: share of the stretch's extra reach this key takes (FULL STRETCH below; 0 on every older key). */
  const FH_SLICE_FREE = { x: -0.10, y: 0.42, z: 1.22 };   // mirrorKey's free hand (see mirrorKey); here because BH_STRETCH mirrors at load
  const K = (o) => Object.assign({}, READY, o, { fL: Object.assign({}, READY.fL, o.fL), fR: Object.assign({}, READY.fR, o.fR) });

  const FH = [
    [-1.10, K({})],
    [-0.70, K({ pY: 20, tY: 35, drop: 0.05, sx: 0.03, fR: { x: 0.30, y: -0.03, yaw: 20 }, hand: { x: 0.25, y: 0.10, z: 1.15 }, u: v(0.3, 0.1, 0.95), free: { x: 0.25, y: 0.40, z: 1.20 }, thr: 0.8 })],
    // UNIT TURN DONE (film −0.52…−0.27): shoulders turned past the hips (30° X-factor, the thorax limit), load on the right leg
    [-0.45, K({ pY: 58, tY: 85, lean: 14, tilt: -4, drop: 0.075, sx: 0.07, fL: { x: -0.30, y: 0.05, yaw: 20 }, fR: { x: 0.33, y: -0.05, yaw: 35 },
                hand: { x: 0.32, y: -0.42, z: 1.32 }, u: v(0.25, -0.25, 0.93), n: v(0.2, 0.9, -0.3), free: { x: 0.62, y: 0.18, z: 1.32 }, thr: 0, pR: v(0.6, -0.6, -0.5) })],
    // RACKET LAG: hips start to open first (legs push), chest still back, racket falls behind; free arm reaches out across toward
    // the ball (film: pointing at the ball, fully extended, −0.22…−0.17 s; review Dec 5)
    [-0.22, K({ pY: 49, tY: 76, lean: 14, tilt: 2, drop: 0.085, sx: 0.06, fL: { x: -0.30, y: 0.05, yaw: 20 }, fR: { x: 0.33, y: -0.05, yaw: 35 },
                hand: { x: 0.52, y: -0.55, z: 1.08 }, zf: 0.3, u: v(0.35, -0.6, 0.15), n: v(0, 0.6, -0.8), free: { x: 0.75, y: 0.45, z: 1.32 }, thr: 0, pR: v(0.6, -0.5, -0.6) })],
    // RACKET DROP (film mean −0.10): hips firing, chest following 30° behind
    [-0.10, K({ pY: 20, tY: 48, lean: 13, tilt: 6, drop: 0.075, sx: 0.03, fL: { x: -0.30, y: 0.05, yaw: 15 }, fR: { x: 0.33, y: -0.05, yaw: 32, heel: 0.2 },
                hand: { x: 0.58, y: -0.30, z: -0.30 }, zf: 1, u: v(0.35, -0.65, -0.65), n: v(0, 0.75, -0.5), free: { x: 0.45, y: 0.36, z: 1.26 }, thr: 0, pR: v(0.7, -0.4, -0.6) })],
    // chest and arm whip; the racket still lags the hand (wrist laid back)
    [-0.04, K({ pY: 2, tY: 20, lean: 11, tilt: 5, drop: 0.06, sx: 0.0, sy: 0.02, fL: { x: -0.30, y: 0.05, yaw: 10 }, fR: { x: 0.33, y: -0.05, yaw: 30, heel: 0.5 },
                hand: { x: 0.62, y: 0.06, z: -0.14 }, zf: 1, u: v(0.85, -0.25, -0.25), n: v(0.05, 1, 0.1), free: { x: 0.25, y: 0.34, z: 1.25 }, thr: 0, pR: v(0.7, -0.2, -0.7) })],
    // CONTACT: legs extended, hips past square, chest square, racket out in front at a long (not locked) arm, face square;
    // free arm folded to the chest; after contact the free hand stays in front of the turning chest and its elbow lifts out to
    // the side (film: "elbow lifting beside the body" at +0.08), so the forearm never cuts through the ribs (review Dec 5)
    [0, K({ pY: -10, tY: -4, lean: 10, tilt: 3, drop: 0.05, sx: -0.02, sy: 0.05, fL: { x: -0.30, y: 0.05, yaw: 5 }, fR: { x: 0.33, y: -0.05, yaw: 25, heel: 0.7 },
            hand: { x: 0.64, y: 0.48, z: -0.05 }, zf: 1, u: v(0.88, 0.42, 0.05), n: v(-0.05, 1, -0.08), free: { x: 0.05, y: 0.30, z: 1.22 }, thr: 0, pR: v(0.6, -0.1, -0.8), pF: v(-0.8, -0.3, 0.1) })],
    // FOREARM PRONATION (windshield wiper): the racket tip rises over the ball, the face turns over
    [0.045, K({ pY: -22, tY: -30, lean: 10, tilt: 0, drop: 0.045, sx: -0.04, sy: 0.07, fL: { x: -0.30, y: 0.05, yaw: 0 }, fR: { x: 0.33, y: -0.05, yaw: 10, heel: 0.9 },
               hand: { x: 0.38, y: 0.72, z: 0.18 }, zf: 1, u: v(0.40, 0.45, 0.80), n: v(-0.75, 0.55, -0.35), free: { x: -0.15, y: 0.30, z: 1.24 }, thr: 0, pR: v(0.95, 0.15, -0.1), pF: v(-0.8, -0.3, 0.3) })],   // elbow out to the side: down → side → up
    // the hand passes in front of the face (it never folds in onto its own shoulder); its height still follows the ball a little
    // (zf 0.4: 1.52 m after a 1.0 m ball, 1.32 m after a low 0.5 m ball), so a low ball's swing isn't rushed upward
    [0.095, K({ pY: -30, tY: -50, lean: 11, tilt: -2, drop: 0.045, sx: -0.05, sy: 0.08, fL: { x: -0.30, y: 0.05, yaw: -6 }, fR: { x: 0.31, y: -0.03, yaw: -10, heel: 1 },
               hand: { x: 0.10, y: 0.70, z: 1.87 }, zf: 0.4, u: v(-0.15, -0.2, 0.97), n: v(0.95, 0.2, 0.2), free: { x: -0.30, y: 0.25, z: 1.28 }, thr: 0, pR: v(0.4, 0.85, -0.2), pF: v(-0.8, -0.3, 0.3), swR: 45 })],
    // FINISH over the far shoulder (film +0.08…+0.15); the back foot pivots onto its toe. Key at +0.17 (review Dec 5): the hand
    // passes over the far shoulder at ~+0.13 s, inside the film range, and the follow-through no longer outruns the contact speed
    [0.17, K({ pY: -35, tY: -62, lean: 12, tilt: -3, drop: 0.045, sx: -0.05, sy: 0.08, fL: { x: -0.30, y: 0.05, yaw: -12 }, fR: { x: 0.30, y: -0.02, yaw: -35, heel: 1 },
               hand: { x: -0.30, y: 0.34, z: 1.45 }, zf: 0, u: v(-0.4, -0.62, 0.68), n: v(0.8, -0.2, 0.55), free: { x: -0.38, y: 0.18, z: 1.32 }, thr: 0, pR: v(-0.1, 0.5, 0.85), pF: v(-0.8, -0.3, 0.3) })],   // elbow up, pointing at the target
    [0.32, K({ pY: -24, tY: -42, lean: 12, drop: 0.045, sx: -0.03, sy: 0.05, fL: { x: -0.28, y: 0.04, yaw: -8 }, fR: { x: 0.28, y: 0, yaw: -20, heel: 0.4 },
               hand: { x: -0.15, y: 0.26, z: 1.32 }, u: v(-0.3, -0.4, 0.86), n: v(0.9, -0.1, 0.4), free: { x: -0.25, y: 0.28, z: 1.24 }, thr: 0.4, pR: v(0.3, 0.8, -0.2) })],
    [0.80, K({})],
  ];

  // racket-arm elbow poles point forward-down through the turn (Biomechanics Coach review, fix 1: backward poles put the
  // elbow on the spine line)
  const BH2 = [
    [-1.10, K({})],
    [-0.85, K({ pY: -25, tY: -45, drop: 0.05, sx: -0.03, hand: { x: -0.15, y: 0.20, z: 1.10 }, u: v(-0.25, 0.25, 0.93), free: { x: -0.05, y: 0.30, z: 1.15 }, thr: 0, two: 1 })],
    // UNIT TURN DONE (film −0.70…−0.59): back to the ball's side, both hands on the handle
    [-0.62, K({ pY: -68, tY: -95, lean: 14, tilt: 4, drop: 0.075, sx: -0.06, fL: { x: -0.32, y: -0.05, yaw: -40 }, fR: { x: 0.18, y: 0.18, yaw: -25 },
                hand: { x: -0.36, y: -0.36, z: 1.22 }, u: v(-0.2, -0.35, 0.92), n: v(-0.1, 0.9, 0.3), thr: 0, two: 1, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.3, -0.5) })],
    [-0.20, K({ pY: -58, tY: -84, lean: 14, tilt: 2, drop: 0.085, sx: -0.05, fL: { x: -0.32, y: -0.05, yaw: -40 }, fR: { x: 0.18, y: 0.18, yaw: -25 },
                hand: { x: -0.52, y: -0.48, z: 1.02 }, zf: 0.3, u: v(-0.4, -0.6, 0.2), n: v(0, 0.6, -0.8), thr: 0, two: 1, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.4, -0.5) })],
    // RACKET DROP (film −0.10…−0.08)
    [-0.09, K({ pY: -30, tY: -58, lean: 13, tilt: -2, drop: 0.075, sx: -0.02, fL: { x: -0.32, y: -0.05, yaw: -35, heel: 0.2 }, fR: { x: 0.18, y: 0.18, yaw: -20 },
                hand: { x: -0.56, y: -0.24, z: -0.28 }, zf: 1, u: v(-0.35, -0.6, -0.7), n: v(0, 0.75, -0.5), thr: 0, two: 1, pR: v(-0.2, 0.4, -0.9), pF: v(-0.8, -0.3, -0.5) })],
    [-0.035, K({ pY: -10, tY: -30, lean: 11, tilt: -3, drop: 0.06, sy: 0.03, fL: { x: -0.32, y: -0.05, yaw: -30, heel: 0.5 }, fR: { x: 0.18, y: 0.18, yaw: -15 },
                 hand: { x: -0.54, y: 0.10, z: -0.12 }, zf: 1, u: v(-0.85, -0.25, -0.25), n: v(-0.05, 1, 0.1), thr: 0, two: 1, pR: v(-0.1, 0.3, -0.95), pF: v(-0.8, -0.1, -0.6) })],
    [0, K({ pY: 0, tY: -8, lean: 10, tilt: -2, drop: 0.05, sy: 0.05, fL: { x: -0.32, y: -0.05, yaw: -25, heel: 0.7 }, fR: { x: 0.18, y: 0.18, yaw: -10 },
            hand: { x: -0.45, y: 0.42, z: -0.05 }, zf: 1, u: v(-0.88, 0.42, 0.05), n: v(0.05, 1, -0.08), thr: 0, two: 1, pR: v(0, -0.1, -1), pF: v(-0.8, 0, -0.6) })],
    [0.05, K({ pY: 15, tY: 22, lean: 10, drop: 0.045, sy: 0.07, fL: { x: -0.32, y: -0.05, yaw: -10, heel: 0.9 }, fR: { x: 0.18, y: 0.18, yaw: 0 },
               hand: { x: -0.15, y: 0.56, z: 0.20 }, zf: 1, u: v(-0.30, 0.55, 0.78), n: v(0.75, 0.55, -0.35), thr: 0, two: 1, pR: v(0.3, 0.6, -0.6), pF: v(-0.5, 0.6, -0.5), swR: 82, swF: -62 })],
    [0.09, K({ pY: 24, tY: 44, lean: 11, drop: 0.045, sy: 0.08, fL: { x: -0.31, y: -0.03, yaw: 15, heel: 1 }, fR: { x: 0.18, y: 0.18, yaw: 6 },
               hand: { x: 0.02, y: 0.56, z: 1.83 }, zf: 0.4, u: v(0.15, -0.2, 0.97), n: v(-0.95, 0.2, 0.2), thr: 0, two: 1, pR: v(0.4, 0.85, -0.2), pF: v(-0.4, 0.85, -0.2), swR: 50, swF: -42 })],
    // FINISH over the right shoulder (film +0.09…+0.16)
    [0.14, K({ pY: 30, tY: 56, lean: 12, drop: 0.045, sy: 0.08, fL: { x: -0.30, y: -0.02, yaw: 30, heel: 1 }, fR: { x: 0.18, y: 0.18, yaw: 10 },
               hand: { x: 0.30, y: 0.30, z: 1.45 }, zf: 0, u: v(0.4, -0.6, 0.68), n: v(-0.8, -0.2, 0.55), thr: 0, two: 1, pR: v(0.3, 0.9, 0.1), pF: v(-0.3, 0.9, 0.1), swR: 25, swF: -22 })],
    [0.34, K({ pY: 20, tY: 38, lean: 12, drop: 0.045, sy: 0.05, fL: { x: -0.28, y: 0, yaw: 15, heel: 0.4 }, fR: { x: 0.22, y: 0.1, yaw: 8 },
               hand: { x: 0.18, y: 0.2, z: 1.32 }, u: v(0.3, -0.4, 0.86), n: v(-0.9, -0.1, 0.4), thr: 0, two: 0.6, pR: v(0.4, 0.7, -0.4), pF: v(-0.4, 0.7, -0.4) })],
    [0.80, K({})],
  ];

  const BH1 = [
    [-1.10, K({})],
    // the racket goes back out IN FRONT of the chest (free hand on the throat), never through it
    [-0.85, K({ pY: -28, tY: -48, drop: 0.055, sx: -0.03, hand: { x: -0.18, y: 0.40, z: 1.12 }, u: v(-0.2, 0.3, 0.93), free: { x: -0.05, y: 0.32, z: 1.15 }, thr: 1 })],
    // turn and step across (closed stance); the free hand carries the racket back on its throat
    [-0.60, K({ pY: -73, tY: -100, lean: 13, tilt: 3, drop: 0.07, sx: -0.05, fL: { x: -0.30, y: -0.20, yaw: -55 }, fR: { x: -0.02, y: 0.30, yaw: -50 },
                hand: { x: -0.34, y: -0.30, z: 1.25 }, u: v(-0.2, -0.3, 0.93), n: v(-0.2, 0.9, 0.3), thr: 1, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.2, -0.55) })],
    // TURN HELD (film: to −0.15 s)
    [-0.15, K({ pY: -67, tY: -94, lean: 13, tilt: 3, drop: 0.08, sx: -0.04, fL: { x: -0.30, y: -0.20, yaw: -55 }, fR: { x: -0.02, y: 0.30, yaw: -50 },
                hand: { x: -0.50, y: -0.44, z: 1.08 }, zf: 0.3, u: v(-0.3, -0.6, 0.6), n: v(-0.1, 0.7, -0.6), thr: 0.9, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.3, -0.5) })],
    // RACKET DROP (film −0.07): the free hand lets go (film ≈ −0.05: still half on the throat here; review Dec 5)
    [-0.07, K({ pY: -48, tY: -74, lean: 12, tilt: 0, drop: 0.075, sx: -0.02, fL: { x: -0.30, y: -0.20, yaw: -52, heel: 0.2 }, fR: { x: -0.02, y: 0.30, yaw: -48 },
                hand: { x: -0.48, y: -0.16, z: -0.25 }, zf: 1, u: v(-0.3, -0.55, -0.78), n: v(0, 0.75, -0.5), free: { x: -0.42, y: -0.10, z: 1.05 }, thr: 0.5, pR: v(-0.3, 0.3, -0.9), pF: v(-0.8, -0.4, -0.45) })],
    // CONTACT: well in front, the body stays sideways (a one-hander does not open up); free hand just released, near the chest
    [0, K({ pY: -30, tY: -48, lean: 10, tilt: -2, drop: 0.055, sy: 0.05, fL: { x: -0.30, y: -0.20, yaw: -48, heel: 0.5 }, fR: { x: -0.02, y: 0.30, yaw: -45 },
            hand: { x: -0.40, y: 0.50, z: -0.05 }, zf: 1, u: v(-0.86, 0.48, 0.1), n: v(0.05, 1, -0.1), free: { x: -0.36, y: -0.08, z: 1.12 }, thr: 0, pR: v(-0.3, 0, -0.95), pF: v(-0.8, -0.5, -0.3) })],
    // ARMS APART (film +0.06, held ~0.5 s): racket arm up toward the target, free arm straight back
    [0.07, K({ pY: -24, tY: -34, lean: 9, tilt: -4, drop: 0.05, sy: 0.06, fL: { x: -0.30, y: -0.20, yaw: -44, heel: 0.8 }, fR: { x: -0.02, y: 0.30, yaw: -42 },
               hand: { x: -0.08, y: 0.56, z: 1.58 }, zf: 0, u: v(0.2, 0.35, 0.91), n: v(0.9, -0.2, -0.2), free: { x: -0.62, y: -0.52, z: 1.22 }, thr: 0, pR: v(-0.5, 0.2, -0.85), pF: v(-0.7, -0.6, -0.4) })],
    [0.55, K({ pY: -22, tY: -32, lean: 9, tilt: -4, drop: 0.05, sy: 0.06, fL: { x: -0.30, y: -0.20, yaw: -44, heel: 0.8 }, fR: { x: -0.02, y: 0.30, yaw: -42 },
               hand: { x: -0.06, y: 0.54, z: 1.55 }, u: v(0.2, 0.35, 0.91), n: v(0.9, -0.2, -0.2), free: { x: -0.60, y: -0.50, z: 1.20 }, thr: 0, pR: v(-0.5, 0.2, -0.85), pF: v(-0.7, -0.6, -0.4) })],
    [0.95, K({})],
  ];

  /* SLICE (backhand side; the forehand slice is its mirror). Clock seen from behind the player: 12 = up, 3 = his right.
     clk(c, f): racket top pointing at c o'clock, f = a little forward. Order MEASURED from film, timing GAME-DESIGN. */
  const clk = (c, f = 0) => norm(v(Math.sin(c * Math.PI / 6), f, Math.cos(c * Math.PI / 6)));
  const SLICE = end => [
    [-1.10, K({})],
    // the racket goes back out IN FRONT of the chest (free hand on the throat), as in BH1; without it the takeback path cut
    // through the chest (review Dec 5)
    [-0.85, K({ pY: -28, tY: -48, drop: 0.055, sx: -0.03, hand: { x: -0.18, y: 0.40, z: 1.12 }, u: v(-0.2, 0.3, 0.93), free: { x: -0.05, y: 0.32, z: 1.15 }, thr: 1 })],
    [-0.55, K({ pY: -60, tY: -88, lean: 12, tilt: -4, drop: 0.06, sx: -0.04, fL: { x: -0.30, y: -0.12, yaw: -45 }, fR: { x: 0.05, y: 0.25, yaw: -40 },
                hand: { x: -0.34, y: -0.18, z: 1.42 }, u: clk(11, -0.1), n: v(-0.1, 0.55, 0.85), thr: 1, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.2, -0.55) })],
    [-0.25, K({ pY: -54, tY: -80, lean: 13, tilt: -2, drop: 0.07, sx: -0.03, fL: { x: -0.30, y: -0.12, yaw: -45 }, fR: { x: 0.05, y: 0.25, yaw: -40 },
                hand: { x: -0.46, y: -0.10, z: 1.30 }, zf: 0.3, u: clk(10, -0.05), n: v(0, 0.6, 0.8), free: { x: -0.30, y: 0.15, z: 1.20 }, thr: 0.3, pR: v(-0.3, 0.4, -0.85), pF: v(-0.8, -0.2, -0.55) })],
    // CONTACT at ~8 o'clock (film 8 / 7.5), face open, body still sideways, free arm going back
    [0, K({ pY: -32, tY: -52, lean: 14, tilt: 3, drop: 0.085, sy: 0.05, fL: { x: -0.30, y: -0.12, yaw: -42, heel: 0.3 }, fR: { x: 0.05, y: 0.25, yaw: -38 },
            hand: { x: -0.42, y: 0.40, z: 0.08 }, zf: 1, u: clk(8, 0.2), n: v(0, 0.6, 0.8), free: { x: -0.45, y: -0.36, z: 1.15 }, thr: 0, pR: v(-0.3, -0.2, -0.95), pF: v(-0.8, -0.5, -0.35) })],
    // FINISH across the body (film: Alcaraz ~5 low, Federer ~3.5 chest high), held
    [0.22, K({ pY: -22, tY: -32, lean: 13, tilt: 4, drop: 0.08, sy: 0.07, fL: { x: -0.30, y: -0.12, yaw: -38, heel: 0.6 }, fR: { x: 0.05, y: 0.25, yaw: -35 },
               hand: { x: 0.06, y: 0.62, z: end.z }, zf: 0, u: clk(end.c, 0.1), n: v(0, 0.35, 0.94), free: { x: -0.58, y: -0.48, z: 1.24 }, thr: 0, pR: v(0.1, 0.2, -0.95), pF: v(-0.7, -0.6, -0.4) })],
    [0.52, K({ pY: -20, tY: -30, lean: 13, tilt: 4, drop: 0.075, sy: 0.07, fL: { x: -0.30, y: -0.12, yaw: -36, heel: 0.5 }, fR: { x: 0.05, y: 0.25, yaw: -34 },
               hand: { x: 0.06, y: 0.60, z: end.z + 0.02 }, u: clk(end.c, 0.1), n: v(0, 0.35, 0.94), free: { x: -0.56, y: -0.46, z: 1.22 }, thr: 0, pR: v(0.1, 0.2, -0.95), pF: v(-0.7, -0.6, -0.4) })],
    // recovery: the free hand comes back round the OUTSIDE of the left hip, not through the back (review Dec 5; GAME-DESIGN)
    [0.74, K({ pY: -10, tY: -15, lean: 12, tilt: 2, drop: 0.055, sy: 0.035, fL: { x: -0.28, y: -0.06, yaw: -22, heel: 0.25 }, fR: { x: 0.15, y: 0.12, yaw: -13 },
               hand: { x: 0.08, y: 0.48, z: 1.0 }, u: v(0.1, 0.5, 0.86), n: v(0.5, 0.2, 0.84), free: { x: -0.42, y: 0.05, z: 1.02 }, thr: 0, pR: v(0.4, -0.1, -0.9), pF: v(-0.9, -0.1, -0.4) })],
    [0.95, K({})],
  ];

  /* SLICE FINISHES FROM FILM (ATP Finals 2019, youtube mdTUrvjbDhc; seconds in datasets/players/<id>/style.json, "slice"). Backhand side only:
     no forehand slice was seen. Order and times after contact SEEN at 0.05 s steps, metres and degrees ESTIMATED. Everything up to contact is
     the shared slice, so the ball, the timing and the reach do not change.
       federer     set (542.9-543.4 s): hand down to the hip, then across and up to shoulder height on his right, held, wide base at +0.5 s
       federerLow  stretched (28.7-29.2 s): the racket keeps going down and stays low by the front knee, free arm thrown back
       djokovic    (560.1-560.8 s): the trunk folds over the front leg, then the arm ends out to his right at shoulder height, racket upright */
  const sL = { x: -0.30, y: -0.12, yaw: -42 }, sR = { x: 0.05, y: 0.25, yaw: -38 }, wL = { x: -0.34, y: 0.02, yaw: -14 }, wR = { x: 0.30, y: 0.10, yaw: -4 };
  const FILM_SLICE = {
    federer: [
      [0.09, K({ pY: -26, tY: -36, lean: 13, tilt: 3, drop: 0.08, sy: 0.06, fL: { ...sL, heel: 0.6 }, fR: sR,
                 hand: { x: -0.10, y: 0.58, z: 0.92 }, u: clk(7, 0.3), n: v(0, 0.45, 0.89), free: { x: -0.46, y: -0.12, z: 1.02 }, thr: 0, pR: v(-0.1, 0, -1), pF: v(-0.8, -0.5, -0.35) })],
      [0.24, K({ pY: -8, tY: 8, lean: 8, tilt: 2, drop: 0.055, sy: 0.07, fL: { x: -0.32, y: -0.10, yaw: -32, heel: 0.8 }, fR: { x: 0.10, y: 0.24, yaw: -28 },
                 hand: { x: 0.62, y: 0.40, z: 1.46 }, u: clk(2, 0.15), n: v(0, 0.7, 0.7), free: { x: -0.36, y: 0.12, z: 0.98 }, thr: 0, pR: v(0.5, -0.2, -0.85), pF: v(-0.9, -0.3, -0.3) })],
      [0.42, K({ pY: -4, tY: 10, lean: 8, tilt: 1, drop: 0.055, sy: 0.05, fL: { x: -0.34, y: -0.06, yaw: -24, heel: 0.4 }, fR: { x: 0.18, y: 0.20, yaw: -16 },
                 hand: { x: 0.60, y: 0.34, z: 1.40 }, u: clk(0.6, 0), n: v(0.1, 0.9, 0.4), free: { x: -0.40, y: 0.16, z: 1.0 }, thr: 0, pR: v(0.5, -0.2, -0.85), pF: v(-0.9, -0.3, -0.3) })],
      [0.62, K({ pY: -2, tY: 2, lean: 11, drop: 0.065, fL: wL, fR: wR, hand: { x: 0.44, y: 0.42, z: 1.12 }, u: v(0.35, 0.3, 0.88), n: v(0.4, 0.7, 0), free: { x: -0.34, y: 0.26, z: 1.04 }, thr: 0, pR: v(0.5, -0.2, -0.85), pF: v(-0.9, -0.2, -0.4) })],
      [0.95, K({})]],
    federerLow: [
      [0.12, K({ pY: -30, tY: -48, lean: 17, tilt: 4, drop: 0.10, sy: 0.08, fL: { ...sL, heel: 0.6 }, fR: sR,
                 hand: { x: -0.30, y: 0.60, z: 0.66 }, u: clk(7.5, 0.3), n: v(-0.2, 0.5, 0.84), free: { x: -0.56, y: -0.46, z: 1.16 }, thr: 0, pR: v(-0.2, 0, -1), pF: v(-0.7, -0.6, -0.4) })],
      [0.42, K({ pY: -26, tY: -38, lean: 15, tilt: 3, drop: 0.10, sy: 0.08, fL: { ...sL, yaw: -36, heel: 0.5 }, fR: { ...sR, yaw: -34 },
                 hand: { x: -0.22, y: 0.62, z: 0.62 }, u: clk(6.3, 0.3), n: v(-0.2, 0.5, 0.84), free: { x: -0.54, y: -0.42, z: 1.12 }, thr: 0, pR: v(-0.1, 0, -1), pF: v(-0.7, -0.6, -0.4) })],
      [0.66, K({ pY: -10, tY: -14, lean: 13, tilt: 1, drop: 0.08, sy: 0.03, fL: wL, fR: { x: 0.24, y: 0.14, yaw: -12 },
                 hand: { x: 0.06, y: 0.52, z: 0.86 }, u: v(0.1, 0.75, 0.2), n: v(0.4, 0.2, 0.84), free: { x: -0.42, y: 0.05, z: 1.02 }, thr: 0, pR: v(0.3, -0.1, -0.95), pF: v(-0.9, -0.1, -0.4) })],
      [0.95, K({})]],
    djokovic: [
      [0.10, K({ pY: -28, tY: -36, lean: 27, tilt: 2, drop: 0.095, sy: 0.08, fL: { ...sL, heel: 0.8 }, fR: sR,
                 hand: { x: -0.06, y: 0.64, z: 0.84 }, u: clk(6.5, 0.3), n: v(0, 0.45, 0.89), free: { x: -0.40, y: -0.10, z: 1.02 }, thr: 0, pR: v(0, 0, -1), pF: v(-0.8, -0.5, -0.35) })],
      [0.27, K({ pY: -10, tY: 8, lean: 21, tilt: 1, drop: 0.08, sy: 0.07, fL: { x: -0.32, y: -0.10, yaw: -32, heel: 0.7 }, fR: { x: 0.10, y: 0.24, yaw: -28 },
                 hand: { x: 0.64, y: 0.44, z: 1.38 }, u: clk(11.6, 0.05), n: v(0, 0.95, 0.2), free: { x: -0.36, y: 0.10, z: 0.96 }, thr: 0, pR: v(0.5, -0.3, -0.8), pF: v(-0.9, -0.3, -0.3) })],
      [0.48, K({ pY: -4, tY: 10, lean: 12, tilt: 1, drop: 0.06, sy: 0.04, fL: { x: -0.34, y: -0.04, yaw: -22, heel: 0.3 }, fR: { x: 0.20, y: 0.18, yaw: -14 },
                 hand: { x: 0.62, y: 0.36, z: 1.40 }, u: clk(11.3, 0.05), n: v(0, 0.95, 0.2), free: { x: -0.38, y: 0.14, z: 0.98 }, thr: 0, pR: v(0.5, -0.3, -0.8), pF: v(-0.9, -0.3, -0.3) })],
      [0.70, K({ lean: 8, drop: 0.035, fL: { x: -0.28, y: 0, yaw: -12 }, fR: { x: 0.26, y: 0.08, yaw: 2 }, hand: { x: 0.42, y: 0.40, z: 1.12 }, u: v(0.2, 0.35, 0.9), n: v(0.5, 0.6, 0), free: { x: -0.30, y: 0.26, z: 1.04 }, thr: 0, pR: v(0.5, -0.2, -0.85), pF: v(-0.9, -0.2, -0.4) })],
      [0.95, K({})]],
  };
  /* which finish he plays: his own from film, low when he is stretched if that was seen; null = the shared one (sliceEnd) */
  const sliceFilm = (id, stretched) => (stretched && FILM_SLICE[id + "Low"] ? id + "Low" : FILM_SLICE[id] ? id : null);

  /* SMASH (overhead): sideways like a serve, free arm pointing up at the ball, racket dropped behind the back, then up and
     through at full reach, pronation, finish across to the left hip. Timing GAME-DESIGN (serve-like, shortened). */
  const SMASH = [
    [-1.10, K({})],
    [-0.75, K({ pY: 70, tY: 88, lean: 4, tilt: -6, drop: 0.03, sx: 0.04, fL: { x: -0.06, y: 0.26, yaw: 75 }, fR: { x: 0.10, y: -0.26, yaw: 85 },
                hand: { x: 0.06, y: -0.12, z: 1.78 }, u: v(0.1, -0.35, 0.93), n: v(1, 0, 0), free: { x: 0.10, y: 0.38, z: 2.05 }, thr: 0, pR: v(0.5, -0.6, -0.2), pF: v(0, 0.5, 0.8) })],
    [-0.30, K({ pY: 72, tY: 90, lean: 2, tilt: -8, drop: 0.05, sx: 0.05, fL: { x: -0.06, y: 0.26, yaw: 75 }, fR: { x: 0.10, y: -0.26, yaw: 85 },
                hand: { x: 0.06, y: -0.16, z: 1.82 }, u: v(0.1, -0.4, 0.9), n: v(1, 0, 0), free: { x: 0.12, y: 0.40, z: 2.10 }, thr: 0, pR: v(0.5, -0.6, -0.2), pF: v(0, 0.5, 0.8) })],
    // racket drop behind the back
    [-0.12, K({ pY: 60, tY: 86, lean: 0, tilt: -10, drop: 0.06, sx: 0.04, fL: { x: -0.06, y: 0.26, yaw: 72 }, fR: { x: 0.10, y: -0.26, yaw: 80, heel: 0.3 },
                hand: { x: 0.04, y: -0.22, z: 1.70 }, u: v(0.05, -0.3, -0.95), n: v(1, 0, 0), free: { x: 0.12, y: 0.40, z: 1.95 }, thr: 0, pR: v(0.5, -0.3, 0.8), pF: v(0, 0.5, 0.6) })],
    [-0.04, K({ pY: 35, tY: 52, lean: 4, tilt: -8, drop: 0.04, sx: 0.02, fL: { x: -0.06, y: 0.26, yaw: 65 }, fR: { x: 0.10, y: -0.26, yaw: 70, heel: 0.6 },
                hand: { x: 0.10, y: 0.02, z: 2.00 }, u: v(0.05, -0.45, 0.89), n: v(0.3, 0.9, 0.3), free: { x: 0.10, y: 0.34, z: 1.60 }, thr: 0, pR: v(0.6, -0.3, 0.6), pF: v(0, 0.4, -0.6) })],
    // CONTACT at full reach above the head, face down through the ball
    [0, K({ pY: 15, tY: 12, lean: 8, tilt: -6, drop: 0.02, sy: 0.04, fL: { x: -0.06, y: 0.26, yaw: 55 }, fR: { x: 0.10, y: -0.26, yaw: 57, heel: 0.8 },
            hand: { x: 0.14, y: 0.24, z: 2.22 }, u: v(0.05, 0.35, 0.94), n: v(0, 0.95, -0.3), free: { x: 0.0, y: 0.32, z: 1.38 }, thr: 0, pR: v(0.7, -0.2, 0.2), pF: v(-0.4, 0.2, -0.9) })],
    [0.08, K({ pY: 0, tY: -12, lean: 18, tilt: -2, drop: 0.04, sy: 0.07, fL: { x: -0.06, y: 0.26, yaw: 40 }, fR: { x: 0.10, y: -0.20, yaw: 40, heel: 1 },
               hand: { x: 0.02, y: 0.58, z: 1.60 }, u: v(-0.1, 0.85, -0.5), n: v(-0.3, 0.45, 0.85), free: { x: -0.10, y: 0.28, z: 1.25 }, thr: 0, pR: v(0.8, 0.1, -0.5), pF: v(-0.6, 0.2, -0.8) })],
    // finish across to the left hip
    [0.26, K({ pY: -10, tY: -34, lean: 24, tilt: 0, drop: 0.06, sy: 0.08, fL: { x: -0.10, y: 0.20, yaw: 20 }, fR: { x: 0.14, y: -0.12, yaw: 10, heel: 0.8 },
               hand: { x: -0.30, y: 0.22, z: 0.88 }, u: v(-0.35, -0.2, -0.9), n: v(0.8, -0.3, 0.2), free: { x: -0.25, y: 0.20, z: 1.08 }, thr: 0, pR: v(0.6, 0.3, -0.7), pF: v(-0.7, 0, -0.7) })],
    [0.75, K({})],
  ];

  /* JUMP SMASH (Ryan, Dec 11: "jump and twist his entire body when hitting a crazy smash from a high curved ball"). The smash's arm, with
     a jump under it and the whole body turning: coil side-on past square with the knees loaded, take off at -0.28 s, hips then chest whip
     round in the air, contact at the top of the jump, the turn carries on past the net line, the legs scissor, land on the left foot.
     jump = the whole body's height off the ground (m at 1.85 m, a free-fall arc: 0.40 m, ~0.57 s in the air; after contact the key times
     are warped, see sample). In the air the feet turn with the hips. GAME-DESIGN, from the smash keys above. */
  const SMASH_JUMP = [
    [-1.10, K({})],
    [-0.78, K({ pY: 60, tY: 84, lean: 4, tilt: -6, drop: 0.04, sx: 0.04, fL: { x: -0.06, y: 0.26, yaw: 70 }, fR: { x: 0.10, y: -0.26, yaw: 85 },
                hand: { x: 0.06, y: -0.12, z: 1.78 }, u: v(0.1, -0.35, 0.93), n: v(1, 0, 0), free: { x: 0.10, y: 0.38, z: 2.05 }, thr: 0, pR: v(0.5, -0.6, -0.2), pF: v(0, 0.5, 0.8) })],
    // LOAD: turned well past side-on, knees bent deep
    [-0.40, K({ pY: 84, tY: 108, lean: 3, tilt: -10, drop: 0.12, sx: 0.05, sy: -0.03, fL: { x: -0.08, y: 0.24, yaw: 82 }, fR: { x: 0.12, y: -0.26, yaw: 96 },
                hand: { x: 0.04, y: -0.18, z: 1.72 }, u: v(0.1, -0.4, 0.9), n: v(1, 0, 0), free: { x: 0.14, y: 0.40, z: 2.00 }, thr: 0, pR: v(0.5, -0.6, -0.2), pF: v(0, 0.5, 0.8) })],
    [-0.28, K({ pY: 82, tY: 110, lean: 1, tilt: -12, drop: 0.03, sx: 0.04, fL: { x: -0.07, y: 0.22, yaw: 80, heel: 1 }, fR: { x: 0.12, y: -0.22, yaw: 94, heel: 1 }, jump: 0.01,
                hand: { x: 0.04, y: -0.22, z: 1.76 }, u: v(0.08, -0.4, 0.6), n: v(1, 0, 0), free: { x: 0.14, y: 0.40, z: 2.05 }, thr: 0, pR: v(0.5, -0.4, 0.3), pF: v(0, 0.5, 0.7) })],
    // IN THE AIR: racket down the back, back knee tucked, hips already turning
    [-0.13, K({ pY: 58, tY: 86, lean: -2, tilt: -12, drop: 0.02, sx: 0.03, fL: { x: -0.10, y: 0.18, yaw: 62, heel: 1 }, fR: { x: 0.14, y: -0.30, yaw: 74, heel: 1, lift: 0.18 }, jump: 0.31,
                hand: { x: 0.04, y: -0.22, z: 1.70 }, u: v(0.05, -0.3, -0.95), n: v(1, 0, 0), free: { x: 0.12, y: 0.40, z: 1.95 }, thr: 0, pR: v(0.5, -0.3, 0.8), pF: v(0, 0.5, 0.6) })],
    [-0.045, K({ pY: 30, tY: 52, lean: 4, tilt: -9, drop: 0.02, sx: 0.02, fL: { x: -0.12, y: 0.12, yaw: 40, heel: 1, lift: 0.04 }, fR: { x: 0.15, y: -0.28, yaw: 46, heel: 1, lift: 0.22 }, jump: 0.39,
                hand: { x: 0.10, y: 0.02, z: 1.99 }, u: v(0.05, -0.45, 0.89), n: v(0.3, 0.9, 0.3), free: { x: 0.10, y: 0.34, z: 1.60 }, thr: 0, pR: v(0.6, -0.3, 0.6), pF: v(0, 0.4, -0.6) })],
    // CONTACT at the top of the jump
    [0, K({ pY: 10, tY: 16, lean: 8, tilt: -7, drop: 0.02, sy: 0.04, fL: { x: -0.14, y: 0.04, yaw: 18, heel: 1, lift: 0.08 }, fR: { x: 0.16, y: -0.20, yaw: 22, heel: 1, lift: 0.20 }, jump: 0.40,
            hand: { x: 0.14, y: 0.24, z: 2.22 }, u: v(0.05, 0.35, 0.94), n: v(0, 0.95, -0.3), free: { x: 0.0, y: 0.32, z: 1.38 }, thr: 0, pR: v(0.7, -0.2, 0.2), pF: v(-0.4, 0.2, -0.9) })],
    [0.08, K({ pY: -22, tY: -38, lean: 18, tilt: -2, drop: 0.04, sy: 0.07, fL: { x: -0.16, y: -0.06, yaw: -16, heel: 1, lift: 0.10 }, fR: { x: 0.16, y: 0.04, yaw: -18, heel: 1, lift: 0.10 }, jump: 0.28,
               hand: { x: 0.06, y: 0.56, z: 1.60 }, u: v(-0.1, 0.85, -0.5), n: v(-0.3, 0.45, 0.85), free: { x: -0.12, y: 0.28, z: 1.25 }, thr: 0, pR: v(0.8, 0.1, -0.5), pF: v(-0.6, 0.2, -0.8) })],
    // LANDING, turned right through (the chest has gone round ~175 degrees since the coil)
    [0.155, K({ pY: -42, tY: -66, lean: 22, tilt: 0, drop: 0.06, sy: 0.08, fL: { x: -0.20, y: -0.06, yaw: -38, heel: 0.6 }, fR: { x: 0.16, y: 0.18, yaw: -42, heel: 0.8, lift: 0.04 }, jump: 0,
               hand: { x: -0.18, y: 0.40, z: 1.12 }, u: v(-0.4, 0.2, -0.85), n: v(0.5, 0.2, 0.6), free: { x: -0.30, y: 0.10, z: 1.14 }, thr: 0, pR: v(0.6, 0.3, -0.7), pF: v(-0.7, 0, -0.7) })],
    [0.28, K({ pY: -38, tY: -62, lean: 20, tilt: 0, drop: 0.11, sy: 0.07, fL: { x: -0.22, y: -0.04, yaw: -34 }, fR: { x: 0.18, y: 0.18, yaw: -34 }, jump: 0,
               hand: { x: -0.28, y: 0.24, z: 0.95 }, u: v(-0.35, -0.2, -0.9), n: v(0.8, -0.3, 0.2), free: { x: -0.32, y: 0.06, z: 1.06 }, thr: 0, pR: v(0.6, 0.3, -0.7), pF: v(-0.7, 0, -0.7) })],
    [0.80, K({})],
  ];

  /* THE LEGS OF A JUMP SMASH (Ryan, Dec 27: "no one jumps and squats mid air, most of them hit and land in one leg"). The arms and trunk above
     stay; only hips and feet change. SEEN on film (Federer, Wimbledon, youtube I9A2xc0YQd8, slow motion): he pushes off ONE leg (3.9-4.8) with
     the other knee driven up, both legs hang long under him in the air (5.4-6.6), and he comes down on ONE leg while the other still trails
     (7.2-8.4). Going back under a lob a right-hander pushes off the right leg and the legs swap in the air (a scissor), so he lands on the left:
     tennis.com "How to hit a scissor-kick overhead". Amounts ESTIMATED. Three ways:
       smashJump  = back under the ball: off the right leg, scissor, down on the left
       smashJumpF = running forward: off the left leg, right knee up, down on the left (the film)
       smashJump2 = for show: off both feet, both legs long, down on both (GAME-DESIGN, Ryan)
     A left-hander is the mirror. Rows: time, [drop, sx, sy], left foot [x, y, lift, heel], right foot [x, y, lift, heel]; drop < 0 lets the hips rise
     until the lower leg is straight. */
  const LEAP_LEGS = {
    smashJump:  [[-0.40, [0.10, 0.05, -0.09], [-0.08, 0.24, 0.02, 1], [0.12, -0.24, 0, 0.1]], [-0.28, [-0.02, 0.05, -0.10], [-0.07, 0.22, 0.20, 1], [0.11, -0.20, 0, 1]],
                 [-0.13, [-0.05, 0.03, -0.05], [-0.09, 0.24, 0.27, 1], [0.11, -0.26, 0.01, 1]], [-0.045, [-0.05, 0.02, 0], [-0.10, 0.13, 0.15, 1], [0.12, -0.20, 0.06, 1]],
                 [0, [-0.05, 0, 0.03], [-0.10, 0.02, 0.05, 1], [0.12, -0.08, 0.13, 1]], [0.08, [-0.05, 0, 0.06], [-0.10, -0.08, 0, 1], [0.12, 0.22, 0.25, 1]],
                 [0.155, [0, -0.02, 0.07], [-0.10, 0.02, 0, 1], [0.12, 0.34, 0.25, 0.8]], [0.215, [0.06, -0.03, 0.12], [-0.10, 0.02, 0, 0.2], [0.13, 0.42, 0.12, 0.3]],
                 [0.29, [0.07, 0, 0.22], [-0.10, 0.02, 0, 0.7], [0.14, 0.44, 0, 0]], [0.42, [0.05, 0.02, 0.24], [-0.16, 0.14, 0.08, 0.8], [0.18, 0.40, 0, 0]]],
    smashJumpF: [[-0.40, [0.09, 0, 0.02], [-0.08, 0.10, 0, 0.1], [0.12, -0.26, 0.05, 1]], [-0.28, [-0.02, 0, 0.08], [-0.07, 0.08, 0, 1], [0.12, 0.16, 0.30, 0.8]],
                 [-0.13, [-0.05, 0.01, 0.07], [-0.09, -0.10, 0.01, 1], [0.12, 0.12, 0.28, 1]], [-0.045, [-0.05, 0.01, 0.06], [-0.10, -0.08, 0.02, 1], [0.12, 0.02, 0.14, 1]],
                 [0, [-0.05, 0, 0.05], [-0.10, 0, 0.02, 1], [0.12, -0.08, 0.10, 1]], [0.08, [-0.05, 0, 0.06], [-0.10, 0.06, 0, 1], [0.13, -0.22, 0.20, 1]],
                 [0.155, [0, -0.02, 0.10], [-0.10, 0.12, 0, 0.9], [0.13, -0.20, 0.30, 1]], [0.215, [0.06, -0.03, 0.17], [-0.10, 0.12, 0, 0], [0.13, 0.02, 0.24, 1]],
                 [0.29, [0.06, 0, 0.27], [-0.10, 0.12, 0, 0.5], [0.14, 0.38, 0.09, 0.4]], [0.42, [0.05, 0.02, 0.30], [-0.15, 0.20, 0.05, 1], [0.18, 0.46, 0, 0]]],
    smashJump2: [[-0.40, [0.13, 0.03, -0.02], [-0.10, 0.18, 0, 0.1], [0.12, -0.18, 0, 0.1]], [-0.28, [-0.02, 0.03, -0.02], [-0.09, 0.16, 0, 1], [0.12, -0.16, 0, 1]],
                 [-0.13, [-0.05, 0.02, 0], [-0.10, 0.06, 0.05, 1], [0.12, -0.20, 0.05, 1]], [-0.045, [-0.05, 0.02, 0.02], [-0.11, -0.04, 0.08, 1], [0.12, -0.22, 0.08, 1]],
                 [0, [-0.05, 0, 0.04], [-0.12, -0.06, 0.06, 1], [0.13, -0.18, 0.07, 1]], [0.08, [-0.05, 0, 0.05], [-0.15, 0.02, 0, 1], [0.15, 0.04, 0, 1]],
                 [0.155, [0, -0.01, 0.06], [-0.19, 0.02, 0, 0.9], [0.17, 0.14, 0, 0.9]], [0.215, [0.08, -0.01, 0.08], [-0.20, 0.02, 0, 0], [0.18, 0.15, 0, 0]],
                 [0.29, [0.09, 0, 0.09], [-0.20, 0.02, 0, 0], [0.18, 0.15, 0, 0]], [0.42, [0.05, 0, 0.08], [-0.21, 0.02, 0, 0], [0.20, 0.12, 0, 0]]],
  };
  const lerpKey = (a, b, w) => { const m = (p, q) => p + (q - p) * w, vv = f => v(m(a[f].x, b[f].x), m(a[f].y, b[f].y), m(a[f].z, b[f].z)), o = Object.assign({}, a);
    for (const f of ["pY", "tY", "lean", "tilt", "thr", "zf"]) o[f] = m(a[f] || 0, b[f] || 0); for (const f of ["hand", "free", "u", "n", "pR", "pF"]) if (a[f] && b[f]) o[f] = vv(f);
    for (const f of ["fL", "fR"]) o[f] = Object.assign({}, a[f], { yaw: m(a[f].yaw, b[f].yaw) }); return o; };
  function leapKeys(kind) {                                     // the smash's own keys, with a key added wherever the legs need one
    const base = SMASH_JUMP, at = t => { const e = base.find(k => Math.abs(k[0] - t) < 1e-6); if (e) return e[1]; let j = 0; while (base[j + 1][0] < t) j++; return lerpKey(base[j][1], base[j + 1][1], (t - base[j][0]) / (base[j + 1][0] - base[j][0])); };
    const legs = LEAP_LEGS[kind].map(([t, h, l, r]) => { const k = at(t); return [t, Object.assign({}, k, { drop: h[0], sx: h[1], sy: h[2], jump: t < -0.3 || t > 0.15 ? 0 : k.jump,
      fL: { x: l[0], y: l[1], yaw: k.fL.yaw, lift: l[2], heel: l[3] }, fR: { x: r[0], y: r[1], yaw: k.fR.yaw, lift: r[2], heel: r[3] } })]; });
    return base.filter(([t]) => t < -0.41 || t > 0.5).concat(legs).sort((a, b) => a[0] - b[0]);
  }

  /* LOB: the same chain as the drive up to contact, but the racket swings low to high with an OPEN face and finishes high
     in front (a lifting swing, no pronation over the ball). GAME-DESIGN. */
  function lobOf(keys, side) {
    const s = side;
    return keys.filter(([t]) => !(t > 0.06 && t < 0.12)).map(([t, k]) => [t > 0 && t < 0.5 ? t * 1.7 : t, k]).map(([t, k]) => {
      if (t < -0.05) return [t, k];
      if (t === -0.04 || t === -0.035) return [t, K(Object.assign({}, k, { hand: Object.assign({}, k.hand, { z: k.hand.z - 0.12 }), u: v(0.8 * s, -0.2, -0.45), n: v(0, 0.8, 0.6) }))];
      if (t === 0) return [t, K(Object.assign({}, k, { hand: Object.assign({}, k.hand, { z: k.hand.z - 0.08 }), u: v(0.85 * s, 0.3, -0.1), n: v(0, 0.55, 0.85) }))];
      if (t > 0 && t < 0.3) return [t, K(Object.assign({}, k, { hand: { x: 0.25 * s, y: 0.72, z: 1.62 }, zf: 0, u: v(0.3 * s, 0.35, 0.89), n: v(-0.1 * s, -0.4, 0.9), pR: v(0.5 * s, 0.7, -0.3), pF: v(-0.5 * s, 0.7, -0.3),
                                                                   swR: s > 0 ? (t < 0.15 ? 62 : 20) : (t < 0.15 ? 90 : 70), swF: s > 0 ? (t < 0.15 ? -70 : -45) : (t < 0.15 ? -65 : -50) }))];
      return [t, k];
    }).filter(([t]) => !(t >= 0.3 && t < 0.7))                // no wrapped drive recovery after a lob: the high finish is held,
      .reduce((o, e) => { o.push(e); if (e[0] > 0.2 && e[0] < 0.3) {
        o.push([0.42, e[1]]);                                  // the high finish, held
      } return o; }, []);   // then back to ready
  }

  /* POWER DRIVE (Ryan, Dec 10: the Kyrgios / Fils monster flat forehand; docs/plans/POWER-LOB-STRETCH-PLAN.md §1). GAME-DESIGN
     throughout: STROKES-REPORT.md has no film of a power drive, so these keys are the normal drive's film keys pushed further.
     What is different from FH, and why:
     - the unit turn is done EARLIER (−0.55 s, FH −0.45) and BIGGER (pelvis 62°, thorax 90°: 28° X-factor, just inside the 30°
       limit), with a deeper knee load (drop 0.10–0.11 H, FH 0.075–0.085): a bigger backswing needs more time and more spring;
     - the racket drops lower ("pat the dog": head well below the hand, face to the ground) at −0.13 s, and the hips fire
       ~60 ms before the chest (pelvis already at 22° while the thorax is still at 50°);
     - contact further in front: grip target 0.52 m further forward than FH and the pelvis 0.11 m more into the ball (sy); the
       arm is then nearly straight (elbow ~9°), so MEASURED in the test page (Sinner, 1.0 m ball) the grip is 0.75 m in front of the front hip, FH 0.46 (+0.29 m; the brief asked ~0.45: more would need more body travel). The face square, and the hand path level through contact (hand.z +0.1 m
       at +0.05 s, FH rises at once into the windshield wiper): a flat drive, no brush up;
     - the back (right) foot leaves the ground just after contact and swings forward (lift), the left foot kicks up and back
       a little: a small airborne turn that lands on the right foot (+0.20 s), the left foot coming down behind (+0.36 s);
     - a full wrap over the far shoulder at +0.20 s (FH +0.17: the bigger arc keeps the joints inside the 22 m/s limit). */
  const FH_POWER = [
    [-1.10, K({})],
    [-0.80, K({ pY: 28, tY: 48, drop: 0.06, sx: 0.04, fR: { x: 0.32, y: -0.04, yaw: 24 }, hand: { x: 0.26, y: 0.04, z: 1.18 }, u: v(0.3, 0.05, 0.95), free: { x: 0.30, y: 0.40, z: 1.22 }, thr: 0.7 })],
    // UNIT TURN DONE, early and big: 28° past the hips, deep load on the right leg, free arm across toward the ball
    [-0.55, K({ pY: 62, tY: 90, lean: 15, tilt: -5, drop: 0.10, sx: 0.09, fL: { x: -0.32, y: 0.08, yaw: 22 }, fR: { x: 0.36, y: -0.08, yaw: 40 },
                hand: { x: 0.30, y: -0.48, z: 1.38 }, u: v(0.25, -0.30, 0.92), n: v(0.2, 0.9, -0.3), free: { x: 0.66, y: 0.22, z: 1.36 }, thr: 0, pR: v(0.6, -0.6, -0.5) })],
    // coil held, legs pushing: the hips start to open first, the racket falls behind
    [-0.28, K({ pY: 52, tY: 80, lean: 15, tilt: 2, drop: 0.11, sx: 0.08, fL: { x: -0.32, y: 0.08, yaw: 22 }, fR: { x: 0.36, y: -0.08, yaw: 40 },
                hand: { x: 0.52, y: -0.62, z: 1.05 }, zf: 0.3, u: v(0.35, -0.6, 0.12), n: v(0, 0.6, -0.8), free: { x: 0.78, y: 0.46, z: 1.34 }, thr: 0, pR: v(0.6, -0.5, -0.6) })],
    // PAT THE DOG: racket head well below the hand, face to the ground; hips at 22°, chest still at 50° (hips lead ~60 ms)
    [-0.13, K({ pY: 22, tY: 50, lean: 14, tilt: 7, drop: 0.10, sx: 0.04, fL: { x: -0.32, y: 0.08, yaw: 16 }, fR: { x: 0.36, y: -0.08, yaw: 36, heel: 0.2 },
                hand: { x: 0.56, y: -0.36, z: -0.40 }, zf: 1, u: v(0.25, -0.50, -0.83), n: v(0.05, 0.45, -0.89), free: { x: 0.48, y: 0.38, z: 1.28 }, thr: 0, pR: v(0.7, -0.4, -0.6) })],
    // the explosive release: chest and arm whip, the racket still lagging, the hand coming through LOW and level
    [-0.05, K({ pY: 0, tY: 22, lean: 12, tilt: 5, drop: 0.08, sx: 0.0, sy: 0.05, fL: { x: -0.32, y: 0.08, yaw: 10 }, fR: { x: 0.36, y: -0.08, yaw: 32, heel: 0.5 },
                hand: { x: 0.62, y: 0.14, z: -0.10 }, zf: 1, u: v(0.85, -0.30, -0.15), n: v(0.05, 1, 0.05), free: { x: 0.26, y: 0.34, z: 1.25 }, thr: 0, pR: v(0.7, -0.2, -0.7) })],
    // CONTACT well in front, face square, hips open past square, weight driving forward onto the left leg
    [0, K({ pY: -14, tY: -10, lean: 11, tilt: 3, drop: 0.065, sx: -0.02, sy: 0.16, fL: { x: -0.32, y: 0.08, yaw: 5 }, fR: { x: 0.36, y: -0.08, yaw: 26, heel: 0.9 },
            hand: { x: 0.60, y: 1.00, z: -0.02 }, zf: 1, u: v(0.82, 0.57, 0.02), n: v(-0.05, 1, 0), free: { x: 0.04, y: 0.30, z: 1.22 }, thr: 0, pR: v(0.6, -0.1, -0.8), pF: v(-0.8, -0.3, 0.1) })],
    // THROUGH THE LINE: the hand keeps going toward the target nearly level (flat drive); the back foot leaves the ground
    [0.05, K({ pY: -26, tY: -40, lean: 11, tilt: 0, drop: 0.045, sx: -0.04, sy: 0.18, fL: { x: -0.33, y: 0.08, yaw: -2, heel: 0.6, lift: 0.03 }, fR: { x: 0.33, y: 0.0, yaw: 8, heel: 1, lift: 0.08 },
               hand: { x: 0.34, y: 1.10, z: 0.10 }, zf: 1, u: v(0.30, 0.90, 0.30), n: v(-0.9, 0.3, -0.3), free: { x: -0.16, y: 0.30, z: 1.24 }, thr: 0, pR: v(0.95, 0.2, -0.1), pF: v(-0.8, -0.3, 0.3) })],
    // the wrap begins: up across the face, in the air, turning
    [0.12, K({ pY: -36, tY: -60, lean: 12, tilt: -2, drop: 0.04, sx: -0.05, sy: 0.19, fL: { x: -0.35, y: 0.04, yaw: -10, heel: 1, lift: 0.06 }, fR: { x: 0.28, y: 0.14, yaw: -14, heel: 0.6, lift: 0.10 },
               hand: { x: 0.06, y: 0.74, z: 1.82 }, zf: 0.35, u: v(-0.15, -0.2, 0.97), n: v(0.95, 0.2, 0.2), free: { x: -0.32, y: 0.24, z: 1.28 }, thr: 0, pR: v(0.4, 0.85, -0.2), pF: v(-0.8, -0.3, 0.3), swR: 45 })],
    // FULL WRAP over the far shoulder; lands on the right foot, the left still up behind
    [0.20, K({ pY: -40, tY: -68, lean: 13, tilt: -3, drop: 0.06, sx: -0.04, sy: 0.19, fL: { x: -0.38, y: -0.04, yaw: -22, heel: 1, lift: 0.07 }, fR: { x: 0.22, y: 0.30, yaw: -40, heel: 0.2 },
               hand: { x: -0.34, y: 0.30, z: 1.50 }, zf: 0, u: v(-0.45, -0.62, 0.64), n: v(0.8, -0.2, 0.55), free: { x: -0.40, y: 0.16, z: 1.32 }, thr: 0, pR: v(-0.1, 0.5, 0.85), pF: v(-0.8, -0.3, 0.3) })],
    // the left foot comes down behind: balanced again
    [0.36, K({ pY: -30, tY: -50, lean: 12, drop: 0.055, sx: -0.02, sy: 0.12, fL: { x: -0.34, y: -0.04, yaw: -16, heel: 0.3 }, fR: { x: 0.24, y: 0.26, yaw: -30 },
               hand: { x: -0.18, y: 0.26, z: 1.34 }, u: v(-0.3, -0.4, 0.86), n: v(0.9, -0.1, 0.4), free: { x: -0.26, y: 0.28, z: 1.24 }, thr: 0.4, pR: v(0.3, 0.8, -0.2) })],
    [0.85, K({})],
  ];

  /* POWER BACKHAND, two hands (GAME-DESIGN, after BH2's film keys): turn done earlier and further (pelvis −72°, thorax −100°:
     the back to the net, the chin on the front shoulder), deeper load, a lower drop, contact 0.24 m further in front, then a
     LONG EXTENSION toward the target (both arms out along the line at +0.06 s) before the high finish over the right shoulder
     (+0.20 s). The back (left) foot leaves the ground and swings round; the body lands on the right foot. */
  const BH_POWER = [
    [-1.10, K({})],
    [-0.92, K({ pY: -28, tY: -48, drop: 0.06, sx: -0.03, hand: { x: -0.15, y: 0.20, z: 1.10 }, u: v(-0.25, 0.25, 0.93), free: { x: -0.05, y: 0.30, z: 1.15 }, thr: 0, two: 1 })],
    [-0.70, K({ pY: -72, tY: -100, lean: 15, tilt: 5, drop: 0.10, sx: -0.07, fL: { x: -0.34, y: -0.06, yaw: -42 }, fR: { x: 0.20, y: 0.18, yaw: -28 },
                hand: { x: -0.38, y: -0.40, z: 1.25 }, u: v(-0.2, -0.38, 0.90), n: v(-0.1, 0.9, 0.3), thr: 0, two: 1, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.3, -0.5) })],
    [-0.26, K({ pY: -62, tY: -90, lean: 15, tilt: 2, drop: 0.11, sx: -0.06, fL: { x: -0.34, y: -0.06, yaw: -42 }, fR: { x: 0.20, y: 0.18, yaw: -28 },
                hand: { x: -0.54, y: -0.52, z: 1.02 }, zf: 0.3, u: v(-0.4, -0.6, 0.15), n: v(0, 0.6, -0.8), thr: 0, two: 1, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.4, -0.5) })],
    // the drop, lower than BH2; hips firing first
    [-0.12, K({ pY: -34, tY: -62, lean: 14, tilt: -2, drop: 0.10, sx: -0.03, fL: { x: -0.34, y: -0.06, yaw: -36, heel: 0.2 }, fR: { x: 0.20, y: 0.18, yaw: -22 },
                hand: { x: -0.57, y: -0.26, z: -0.36 }, zf: 1, u: v(-0.30, -0.55, -0.78), n: v(0, 0.5, -0.86), thr: 0, two: 1, pR: v(-0.2, 0.4, -0.9), pF: v(-0.8, -0.3, -0.5) })],
    [-0.045, K({ pY: -12, tY: -32, lean: 12, tilt: -3, drop: 0.075, sy: 0.05, fL: { x: -0.34, y: -0.06, yaw: -30, heel: 0.5 }, fR: { x: 0.20, y: 0.18, yaw: -15 },
                 hand: { x: -0.55, y: 0.14, z: -0.10 }, zf: 1, u: v(-0.85, -0.25, -0.18), n: v(-0.05, 1, 0.08), thr: 0, two: 1, pR: v(-0.1, 0.3, -0.95), pF: v(-0.8, -0.1, -0.6) })],
    [0, K({ pY: 2, tY: -6, lean: 11, tilt: -2, drop: 0.06, sy: 0.10, fL: { x: -0.34, y: -0.06, yaw: -24, heel: 0.8 }, fR: { x: 0.20, y: 0.18, yaw: -10 },
            hand: { x: -0.46, y: 0.66, z: -0.03 }, zf: 1, u: v(-0.82, 0.57, 0.02), n: v(0.05, 1, 0), thr: 0, two: 1, pR: v(0, -0.1, -1), pF: v(-0.8, 0, -0.6) })],
    // LONG EXTENSION toward the target, level; the back foot leaves the ground
    [0.06, K({ pY: 14, tY: 28, lean: 10, drop: 0.045, sy: 0.13, fL: { x: -0.32, y: -0.02, yaw: -8, heel: 1, lift: 0.08 }, fR: { x: 0.20, y: 0.18, yaw: 0, heel: 0.3, lift: 0.02 },
               hand: { x: -0.12, y: 0.90, z: 0.12 }, zf: 1, u: v(-0.25, 0.92, 0.30), n: v(0.9, 0.3, -0.3), thr: 0, two: 1, pR: v(0.3, 0.6, -0.6), pF: v(-0.5, 0.6, -0.5), swR: 82, swF: -62 })],
    [0.13, K({ pY: 26, tY: 48, lean: 11, drop: 0.04, sy: 0.15, fL: { x: -0.24, y: 0.10, yaw: 14, heel: 0.7, lift: 0.10 }, fR: { x: 0.20, y: 0.18, yaw: 6, lift: 0.04 },
               hand: { x: 0.04, y: 0.62, z: 1.85 }, zf: 0.4, u: v(0.15, -0.2, 0.97), n: v(-0.95, 0.2, 0.2), thr: 0, two: 1, pR: v(0.4, 0.85, -0.2), pF: v(-0.4, 0.85, -0.2), swR: 50, swF: -42 })],
    // HIGH FINISH with both hands over the right shoulder; landed on the right foot, the left swung round in front
    [0.20, K({ pY: 32, tY: 58, lean: 12, drop: 0.055, sy: 0.15, fL: { x: -0.14, y: 0.24, yaw: 30, heel: 0.6, lift: 0.04 }, fR: { x: 0.20, y: 0.18, yaw: 12 },
               hand: { x: 0.30, y: 0.30, z: 1.60 }, zf: 0, u: v(0.4, -0.6, 0.68), n: v(-0.8, -0.2, 0.55), thr: 0, two: 1, pR: v(0.3, 0.9, 0.1), pF: v(-0.3, 0.9, 0.1), swR: 25, swF: -22 })],
    [0.38, K({ pY: 22, tY: 40, lean: 12, drop: 0.05, sy: 0.10, fL: { x: -0.18, y: 0.20, yaw: 18, heel: 0.2 }, fR: { x: 0.22, y: 0.14, yaw: 8 },
               hand: { x: 0.18, y: 0.22, z: 1.34 }, u: v(0.3, -0.4, 0.86), n: v(-0.9, -0.1, 0.4), thr: 0, two: 0.6, pR: v(0.4, 0.7, -0.4), pF: v(-0.4, 0.7, -0.4) })],
    [0.85, K({})],
  ];

  /* POWER BACKHAND, one hand (Federer, Tsitsipas; GAME-DESIGN after BH1's film keys): a longer, deeper turn held to −0.15 s,
     a lower drop, contact 0.12 m further in front, and the arms split WIDER at the finish (Federer / Wawrinka: the racket
     arm high toward the target, the free arm straight back, chest open a little more), held. The back foot lifts at the
     finish and comes down beside. */
  const BH1_POWER = [
    [-1.10, K({})],
    [-0.88, K({ pY: -30, tY: -50, drop: 0.06, sx: -0.03, hand: { x: -0.18, y: 0.40, z: 1.12 }, u: v(-0.2, 0.3, 0.93), free: { x: -0.05, y: 0.32, z: 1.15 }, thr: 1 })],
    [-0.62, K({ pY: -76, tY: -104, lean: 14, tilt: 4, drop: 0.09, sx: -0.06, fL: { x: -0.30, y: -0.22, yaw: -58 }, fR: { x: -0.02, y: 0.32, yaw: -52 },
                hand: { x: -0.34, y: -0.34, z: 1.28 }, u: v(-0.2, -0.32, 0.92), n: v(-0.2, 0.9, 0.3), thr: 1, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.2, -0.55) })],
    [-0.15, K({ pY: -70, tY: -98, lean: 14, tilt: 3, drop: 0.10, sx: -0.05, fL: { x: -0.30, y: -0.22, yaw: -58 }, fR: { x: -0.02, y: 0.32, yaw: -52 },
                hand: { x: -0.50, y: -0.48, z: 1.06 }, zf: 0.3, u: v(-0.3, -0.62, 0.58), n: v(-0.1, 0.7, -0.6), thr: 0.9, pR: v(-0.2, 0.5, -0.85), pF: v(-0.8, -0.3, -0.5) })],
    [-0.07, K({ pY: -50, tY: -76, lean: 13, tilt: 0, drop: 0.09, sx: -0.02, fL: { x: -0.30, y: -0.22, yaw: -54, heel: 0.2 }, fR: { x: -0.02, y: 0.32, yaw: -50 },
                hand: { x: -0.48, y: -0.18, z: -0.32 }, zf: 1, u: v(-0.3, -0.5, -0.81), n: v(0, 0.6, -0.8), free: { x: -0.42, y: -0.10, z: 1.05 }, thr: 0.5, pR: v(-0.3, 0.3, -0.9), pF: v(-0.8, -0.4, -0.45) })],
    [0, K({ pY: -30, tY: -46, lean: 10, tilt: -2, drop: 0.06, sy: 0.08, fL: { x: -0.30, y: -0.22, yaw: -48, heel: 0.6 }, fR: { x: -0.02, y: 0.32, yaw: -45 },
            hand: { x: -0.40, y: 0.62, z: -0.03 }, zf: 1, u: v(-0.84, 0.54, 0.05), n: v(0.05, 1, -0.05), free: { x: -0.38, y: -0.10, z: 1.12 }, thr: 0, pR: v(-0.3, 0, -0.95), pF: v(-0.8, -0.5, -0.3) })],
    // ARMS SPLIT WIDE, the back foot up
    [0.08, K({ pY: -22, tY: -30, lean: 9, tilt: -4, drop: 0.05, sy: 0.10, fL: { x: -0.30, y: -0.20, yaw: -44, heel: 1, lift: 0.06 }, fR: { x: -0.02, y: 0.32, yaw: -42 },
               hand: { x: -0.02, y: 0.62, z: 1.68 }, zf: 0, u: v(0.2, 0.35, 0.91), n: v(0.9, -0.2, -0.2), free: { x: -0.70, y: -0.58, z: 1.26 }, thr: 0, pR: v(-0.5, 0.2, -0.85), pF: v(-0.7, -0.6, -0.4) })],
    [0.55, K({ pY: -20, tY: -28, lean: 9, tilt: -4, drop: 0.05, sy: 0.10, fL: { x: -0.26, y: -0.10, yaw: -40, heel: 0.6 }, fR: { x: -0.02, y: 0.32, yaw: -40 },
               hand: { x: 0.00, y: 0.60, z: 1.64 }, u: v(0.2, 0.35, 0.91), n: v(0.9, -0.2, -0.2), free: { x: -0.68, y: -0.56, z: 1.24 }, thr: 0, pR: v(-0.5, 0.2, -0.85), pF: v(-0.7, -0.6, -0.4) })],
    [0.95, K({})],
  ];

  /* FULL STRETCH (Ryan, Dec 10: "fully extends to barely get a piece of it"; plan §1). GAME-DESIGN. Forehand side; the
     backhand is the same lunge to the left (built below). One last long stride with the racket-side leg: the front knee
     deep (~95–100°, under the 137° limit), the back leg near straight (the pelvis is as low as the back leg allows), the
     trunk leaning out over the front leg (tilt + lean), the racket arm at full length at or below shoulder height with
     the racket continuing its line, the free arm thrown out the other way for balance JUST AFTER contact (before it, it keeps the forehand's own track: out toward the ball, folding to the chest at contact; a free arm folded behind the back or held straight out during a late blend made the elbow swivel jump, so this is also what keeps it glitch-free). A short backswing (no time), a
     BLOCK at contact and a short flick (+0.08 s), no follow-through, then the push back off the front leg.
     rx: how much of the extra reach (ctx.reach = the game's p.stretchReach, m) a key takes; sample() moves the hand, the
     pelvis, both feet, the lean and the knee load by it (see applyReach), so a longer stretch is a longer lunge, never
     just a longer arm. +1 = toward the forehand side, −1 = backhand. */
  /* THE TWEENER (Ryan, Dec 27; src/ball/tweener.js): he has his back to the net, so here "forward" (y) is AWAY from the net, toward the baseline.
     SEEN on film (Federer v Dabul, US Open 2010, youtube 51ZeCjns6rI, slow motion): he runs with the racket in front of the chest (330.4-331.0), it
     comes up tall beside the head (331.1-331.4), weight on the right leg, the left knee lifted, eyes down (331.5-331.7), then down in front of
     him between legs that are wide apart, ball at shin height (331.84-331.96), and on out behind him, the trunk well forward (332.1-332.4).
     Angles and distances ESTIMATED from those frames. */
  const TWEENER = [
    [-1.10, K({ hand: { x: 0.16, y: 0.32, z: 1.10 }, u: v(0.15, 0.25, 0.95), thr: 0, free: { x: -0.30, y: 0.22, z: 1.10 } })],
    [-0.62, K({ pY: 6, tY: 20, lean: 10, drop: 0.04, hand: { x: 0.34, y: 0.14, z: 1.36 }, u: v(0.12, -0.05, 0.99), n: v(0.98, 0.1, -0.1), free: { x: -0.28, y: 0.32, z: 1.20 }, thr: 0, pR: v(0.8, -0.3, -0.5) })],
    [-0.34, K({ pY: 8, tY: 26, lean: 18, drop: 0.055, sx: 0.06, fL: { x: -0.20, y: 0.22, yaw: -8, heel: 0.5, lift: 0.20 }, fR: { x: 0.20, y: -0.06, yaw: 12 },
                hand: { x: 0.34, y: 0.16, z: 1.52 }, u: v(0.08, -0.22, 0.97), n: v(0.98, 0.1, -0.05), free: { x: -0.42, y: 0.26, z: 1.18 }, thr: 0, pR: v(0.8, -0.3, -0.5), pF: v(-0.7, -0.4, -0.5) })],
    [-0.17, K({ pY: 4, tY: 16, lean: 30, drop: 0.09, sx: 0.03, sy: 0.02, fL: { x: -0.34, y: 0.24, yaw: -14 }, fR: { x: 0.30, y: -0.14, yaw: 16, heel: 0.3 },
                hand: { x: 0.24, y: 0.52, z: 1.18 }, u: v(0.02, 0.74, 0.67), n: v(0.35, -0.62, 0.70), free: { x: -0.50, y: 0.14, z: 1.10 }, thr: 0, pR: v(0.8, 0.1, -0.5), pF: v(-0.7, -0.5, -0.4) })],
    [-0.07, K({ pY: 0, tY: 6, lean: 38, drop: 0.085, sy: 0.02, fL: { x: -0.33, y: 0.22, yaw: -16 }, fR: { x: 0.32, y: -0.16, yaw: 18, heel: 0.5 },
                hand: { x: 0.10, y: 0.50, z: 0.60 }, zf: 0.5, u: v(0, 0.60, -0.80), n: v(0.05, -0.80, -0.60), free: { x: -0.54, y: 0.06, z: 1.04 }, thr: 0, pR: v(0.8, 0.1, -0.5), pF: v(-0.7, -0.6, -0.3) })],
    // CONTACT between the feet: the racket hangs from the hand and already points back through the legs
    [0, K({ pY: 0, tY: 2, lean: 42, drop: 0.09, sy: 0.02, fL: { x: -0.34, y: 0.20, yaw: -16 }, fR: { x: 0.33, y: -0.16, yaw: 18, heel: 0.5 },
            hand: { x: 0.02, y: 0.34, z: 0.44 }, zf: 1, u: v(0, -0.42, -0.91), n: v(0, -0.91, 0.42), free: { x: -0.54, y: 0.0, z: 1.02 }, thr: 0, pR: v(0.8, 0.0, -0.5), pF: v(-0.7, -0.6, -0.2) })],
    [0.09, K({ pY: -2, tY: -4, lean: 45, drop: 0.09, sy: 0.02, fL: { x: -0.34, y: 0.20, yaw: -16 }, fR: { x: 0.33, y: -0.16, yaw: 18, heel: 0.5 },
               hand: { x: 0.0, y: 0.22, z: 0.74 }, zf: 0, u: v(0, -0.93, -0.36), n: v(0, -0.36, 0.93), free: { x: -0.52, y: 0.0, z: 1.02 }, thr: 0, pR: v(0.8, 0.0, -0.5), pF: v(-0.7, -0.6, -0.2) })],
    [0.26, K({ pY: -2, tY: -4, lean: 42, drop: 0.08, sy: 0.02, fL: { x: -0.33, y: 0.20, yaw: -14 }, fR: { x: 0.32, y: -0.14, yaw: 16, heel: 0.3 },
               hand: { x: 0.02, y: 0.24, z: 0.76 }, u: v(0.02, -0.88, -0.47), n: v(0, -0.47, 0.88), free: { x: -0.48, y: 0.06, z: 1.04 }, thr: 0, pR: v(0.8, 0.0, -0.5), pF: v(-0.7, -0.6, -0.3) })],
    [0.46, K({ pY: 0, tY: 8, lean: 28, drop: 0.075, fL: { x: -0.30, y: 0.12, yaw: -10 }, fR: { x: 0.30, y: -0.06, yaw: 12, heel: 0.2 },
               hand: { x: 0.22, y: 0.44, z: 0.90 }, u: v(0.25, 0.62, -0.30), n: v(0.5, -0.5, 0.6), free: { x: -0.33, y: 0.20, z: 1.08 }, thr: 0, pR: v(0.8, -0.1, -0.5) })],
    [0.90, K({})],
  ];
  /* The lunge as first written had the thighs up to 130 deg apart and the hips turned past what a hip allows (57 % of its poses;
     tools/body3d/limits.js). HUMAN_LUNGE closes both feet in, lifts the pelvis and carries it out over the front leg: every pose is
     inside datasets/anatomy/joints.json and the hand gets 5 cm FARTHER out than before. Found by search over balls 0.45-1.2 m high
     and extra reach 0-0.5 m. GAME-DESIGN. w: how much of it a key takes. */
  const HUMAN_LUNGE = { pY: 8, up: 0.10, sx: 0.12, lean: 5, front: 0.14, frontFwd: 0.21, back: 0.12, free: { x: 0.20, y: 0.12, z: -0.06 } };
  const humanLunge = ([t, k]) => { const w = t <= -0.5 || t >= 0.8 ? 0 : t < -0.3 ? 0.4 : t > 0.4 ? 0.5 : 1, L = HUMAN_LUNGE; if (!w) return [t, k];
    return [t, Object.assign({}, k, { pY: k.pY + L.pY * w, drop: Math.max(0.03, k.drop - L.up * w), sx: k.sx + L.sx * w, lean: k.lean + L.lean * w, free: Object.assign({}, k.free, { x: k.free.x + L.free.x * w, y: k.free.y + L.free.y * w, z: k.free.z + L.free.z * w }),      // the free arm goes with the body, clear of the shoulder (closer in, its elbow flipped over)
      fR: Object.assign({}, k.fR, { x: k.fR.x - L.front * w, y: k.fR.y + L.frontFwd * w }), fL: Object.assign({}, k.fL, { x: k.fL.x + L.back * w }) })]; };
  const FH_STRETCH = [
    [-1.10, K({})],
    // running at the ball: short takeback
    [-0.75, K({ pY: 25, tY: 40, lean: 14, drop: 0.05, sx: 0.06, fR: { x: 0.32, y: 0.0, yaw: 25 }, hand: { x: 0.30, y: -0.08, z: 1.15 }, u: v(0.35, -0.1, 0.93), free: { x: 0.10, y: 0.38, z: 1.18 }, thr: 0.4 })],
    // the last stride begins
    [-0.40, K({ pY: 40, tY: 58, lean: 15, tilt: 2, drop: 0.08, sx: 0.16, fL: { x: -0.28, y: 0.0, yaw: 16 }, fR: { x: 0.50, y: 0.06, yaw: 48 },
                hand: { x: 0.50, y: -0.18, z: 1.10 }, u: v(0.4, -0.3, 0.86), n: v(0.2, 0.9, -0.3), free: { x: 0.62, y: 0.30, z: 1.30 }, thr: 0, pR: v(0.6, -0.6, -0.5), rx: 0.3 })],
    // the lunge foot lands; the free arm points at the ball (as in FH)
    [-0.16, K({ pY: 42, tY: 50, lean: 19, tilt: 7, drop: 0.17, sx: 0.32, fL: { x: -0.34, y: -0.04, yaw: 12, heel: 0.5 }, fR: { x: 0.82, y: 0.18, yaw: 58 },
                hand: { x: 1.00, y: 0.06, z: 0.12 }, zf: 0.7, u: v(0.6, -0.1, 0.4), n: v(0, 0.9, -0.4), free: { x: 0.62, y: 0.42, z: 1.28 }, thr: 0, pR: v(0.7, -0.4, -0.6), rx: 0.8 })],
    // CONTACT at full length: deep front knee, back leg straight, trunk out over the front leg, arm and racket in one line
    [0, K({ pY: 38, tY: 32, lean: 22, tilt: 12, drop: 0.23, sx: 0.40, sy: 0.05, fL: { x: -0.36, y: -0.06, yaw: 10, heel: 0.9 }, fR: { x: 0.86, y: 0.22, yaw: 55 },
            hand: { x: 1.30, y: 0.40, z: 0 }, zf: 1, u: v(0.80, 0.56, -0.15), n: v(-0.35, 0.92, 0.1), free: { x: 0.30, y: 0.30, z: 1.22 }, thr: 0, pR: v(0.6, -0.3, -0.7), rx: 1 })],
    // the short flick: the racket tip comes round a little, nothing more
    [0.08, K({ pY: 34, tY: 24, lean: 22, tilt: 12, drop: 0.23, sx: 0.40, sy: 0.06, fL: { x: -0.36, y: -0.06, yaw: 10, heel: 0.9 }, fR: { x: 0.86, y: 0.22, yaw: 55 },
               hand: { x: 1.22, y: 0.56, z: 0.12 }, zf: 1, u: v(0.55, 0.78, 0.25), n: v(-0.75, 0.6, 0.2), free: { x: 0.02, y: 0.10, z: 1.24 }, thr: 0, pR: v(0.6, -0.2, -0.75), rx: 1 })],
    // held a moment at full stretch, then the push back off the front leg
    [0.24, K({ pY: 34, tY: 30, lean: 20, tilt: 10, drop: 0.21, sx: 0.37, sy: 0.05, fL: { x: -0.36, y: -0.06, yaw: 10, heel: 0.7 }, fR: { x: 0.86, y: 0.22, yaw: 55 },
               hand: { x: 1.00, y: 0.46, z: 0.95 }, zf: 0, u: v(0.6, 0.7, 0.35), n: v(-0.7, 0.6, 0.3), free: { x: -0.10, y: -0.06, z: 1.24 }, thr: 0, pR: v(0.6, -0.3, -0.7), rx: 0.95 })],
    [0.50, K({ pY: 26, tY: 34, lean: 16, tilt: 4, drop: 0.11, sx: 0.18, sy: 0.02, fL: { x: -0.30, y: -0.02, yaw: 10, heel: 0.2 }, fR: { x: 0.56, y: 0.12, yaw: 40, heel: 0.3 },
               hand: { x: 0.45, y: 0.36, z: 1.05 }, u: v(0.35, 0.5, 0.79), n: v(-0.8, 0.5, 0.2), free: { x: -0.20, y: 0.34, z: 1.18 }, thr: 0.4, pR: v(0.6, -0.4, -0.6), rx: 0.4 })],
    [0.95, K({})],
  ].map(humanLunge);
  /* The backhand stretch: the same lunge to the LEFT on the left leg (open stance; mirrorKey), the racket arm reaching across
     at full length with ONE hand (a two-hander lets go at full stretch: GAME-DESIGN), the chest turned a little further so the
     right shoulder comes forward and the arm stays clear of the chest. The free (left) arm is thrown back and out behind, the
     one-hander's counterbalance (BH1's film: free arm straight back), since across the body it would cross the chest. Elbow
     poles as BH1's (racket elbow down, free elbow back). */
  // free-hand targets RELATIVE to the lunge's pelvis shift (x + sx): the body has moved 0.2–0.4 m to the left
  const BH_STRETCH_FREE = { "-0.75": { x: -0.06, y: 0.36, z: 1.16 }, "-0.4": { x: -0.24, y: 0.0, z: 1.18 }, "-0.16": { x: -0.55, y: -0.10, z: 1.20 }, "0.5": { x: -0.30, y: 0.12, z: 1.15 } };
  const BH_STRETCH_THR = { "-0.4": 0.8, "-0.16": 0.4 };   // the free hand rides the throat through the takeback, lets go for the reach
  const BH_STRETCH = FH_STRETCH.map(([t, k]) => {
    if (t <= -1.0 || t >= 0.9) return [t, k];
    const m = mirrorKey(k), extra = t >= -0.2 && t <= 0.3 ? 12 : 6, f = BH_STRETCH_FREE[String(t)] || { x: -0.75, y: -0.25, z: 1.20 };
    return [t, Object.assign(m, { tY: m.tY - extra, two: 0, thr: BH_STRETCH_THR[String(t)] || 0, free: { x: m.sx + f.x, y: f.y, z: f.z },
      pR: v(-0.3, 0, -0.95), pF: v(-0.7, -0.6, -0.4) })];
  });

  /* LASSO FOREHAND (Ryan, Dec 12: Nadal v Shelton film, youtube RZqWsxd9WlY, 60 fps, watched frame by frame; datasets/players/
     {nadal,shelton}/style.json). Same turn, drop and contact as FH; after contact the racket does NOT wrap round the far shoulder:
     it goes straight up, the hand finishes above the head on its OWN side and the racket lies over the head pointing the other way,
     then comes back down outside. MEASURED (+-0.02 s): racket above the head +0.04 s, hand over the head +0.10 s, held to ~+0.25 s
     (Nadal 90.79-91.03 and 651.8-652.3), ready again ~+0.6 s; the FRONT foot leaves the ground round contact, weight on the back leg
     (Nadal 90.70-90.85, Shelton 375.54-375.78). Angles and metres: ESTIMATED by eye from those frames. */
  const FH_LASSO = FH.filter(([t]) => t <= 0).map(([t, k]) => t < -0.01 ? [t, k] : [t, Object.assign({}, k, { sx: 0.0, sy: 0.04, fL: Object.assign({}, k.fL, { lift: 0.05, heel: 1 }) })]).concat([
    [0.045, K({ pY: -22, tY: -30, lean: 8, tilt: 1, drop: 0.045, sx: 0.03, sy: 0.03, fL: { x: -0.30, y: 0.08, yaw: 0, heel: 1, lift: 0.10 }, fR: { x: 0.33, y: -0.05, yaw: 12, heel: 0.5 },
               hand: { x: 0.52, y: 0.66, z: 0.30 }, zf: 1, u: v(0.45, 0.30, 0.84), n: v(-0.75, 0.6, 0.2), free: { x: -0.15, y: 0.30, z: 1.24 }, pR: v(0.95, 0.1, -0.2), pF: v(-0.8, -0.3, 0.3), thr: 0 })],
    [0.10, K({ pY: -28, tY: -45, lean: 3, tilt: 2, drop: 0.04, sx: 0.05, sy: 0.02, fL: { x: -0.30, y: 0.08, yaw: -4, heel: 0.8, lift: 0.08 }, fR: { x: 0.32, y: -0.04, yaw: 0, heel: 0.6 },
               hand: { x: 0.44, y: 0.44, z: 1.86 }, zf: 0.2, u: v(-0.35, 0.15, 0.92), n: v(-0.3, 0.9, -0.2), free: { x: -0.30, y: 0.25, z: 1.28 }, pR: v(0.95, 0.15, -0.1), pF: v(-0.8, -0.3, 0.3), thr: 0 })],
    [0.19, K({ pY: -26, tY: -40, lean: 1, tilt: 4, drop: 0.045, sx: 0.04, sy: 0.02, fL: { x: -0.30, y: 0.06, yaw: -8, heel: 0.3, lift: 0.02 }, fR: { x: 0.31, y: -0.03, yaw: -8, heel: 0.6 },
               hand: { x: 0.26, y: 0.20, z: 2.00 }, u: v(-0.93, -0.30, 0.12), n: v(0.2, 0.5, 0.85), free: { x: -0.32, y: 0.24, z: 1.22 }, pR: v(0.95, 0.1, 0), pF: v(-0.8, -0.3, 0.2), thr: 0 })],
    [0.29, K({ pY: -22, tY: -34, lean: 4, tilt: 2, drop: 0.05, sx: 0.02, sy: 0.02, fL: { x: -0.29, y: 0.05, yaw: -8 }, fR: { x: 0.30, y: -0.02, yaw: -8, heel: 0.4 },
               hand: { x: 0.30, y: 0.14, z: 1.97 }, u: v(-0.80, -0.50, 0.12), n: v(0.4, 0.2, 0.89), free: { x: -0.30, y: 0.26, z: 1.22 }, pR: v(0.95, 0, 0), pF: v(-0.8, -0.3, 0), thr: 0 })],
    [0.48, K({ pY: -10, tY: -14, lean: 9, drop: 0.05, sx: 0.01, hand: { x: 0.48, y: 0.30, z: 1.42 }, u: v(0.05, -0.15, 0.99), n: v(0.9, 0.2, 0), free: { x: -0.18, y: 0.34, z: 1.18 }, pR: v(0.85, -0.2, -0.45), thr: 0 })],
    [0.85, K({})],
  ]);

  /* LONG VOLLEYS (Ryan, Dec 26: "a little crossover with the legs", "the body moves through the ball", "the ball is kind of half slapped";
     "all the volleys look the same": ONE motion for all 22). Watched frame by frame: Djokovic, youtube tdSNnrjsDAQ (slow motion, Queen's
     practice), forehand 51.0-61.0 s, backhand 184.5-194.5 s; crossed feet also on Alcaraz, yEIldRG8kQ8 40-42 s. The order of the poses and
     which leg crosses are SEEN; real seconds assume the film is about 5.5 times slowed (ESTIMATED), metres and degrees ESTIMATED.
       forehand  wide base; racket up on his right with the turn, no big backswing; the left foot goes forward; the racket head falls back
                 and slaps through at waist to chest height; the right leg crosses BEHIND the left as the ball goes; short finish, racket
                 upright in front of the far shoulder; the right foot comes round to a wide base again
       backhand  ONE hand for everyone: the free hand holds the throat until the racket goes, then flies straight back (arms apart); the right
                 foot steps across in front before contact, the left leg trails and crosses behind after it
     The elbows hang down in the turn (pF, pR): a ball that turns out to be a smash then lifts them the same way round, with no snap.
     The extra steps of a moving player come from walkThrough (index.html). */
  const FH_VOLLEY = [
    [-1.10, K({})],
    [-0.52, K({ pY: 4, tY: 6, lean: 14, drop: 0.055, fL: { x: -0.32, y: 0.02, yaw: -10 }, fR: { x: 0.32, y: 0, yaw: 12 }, hand: { x: 0.14, y: 0.38, z: 1.14 }, u: v(0.1, 0.35, 0.93), n: v(0.9, 0.4, 0), free: { x: 0.03, y: 0.44, z: 1.22 }, thr: 1 })],
    // the turn: racket up beside him, free arm out in front
    [-0.30, K({ pY: 22, tY: 42, lean: 12, tilt: 2, drop: 0.06, sx: 0.05, sy: 0.02, fL: { x: -0.24, y: 0.10, yaw: 10, heel: 0.5, lift: 0.03 }, fR: { x: 0.34, y: -0.04, yaw: 34 },
                hand: { x: 0.50, y: 0.14, z: 1.26 }, zf: 0.2, u: v(0.35, -0.10, 0.93), n: v(-0.4, 0.9, 0), free: { x: -0.10, y: 0.56, z: 1.24 }, thr: 0, pR: v(0.6, -0.5, -0.6), pF: v(-0.2, -0.1, -0.97) })],
    // the left foot goes forward, the racket head lies back
    [-0.12, K({ pY: 24, tY: 36, lean: 13, tilt: 4, drop: 0.075, sx: 0.04, sy: 0.12, fL: { x: -0.02, y: 0.40, yaw: 22 }, fR: { x: 0.30, y: -0.06, yaw: 40, heel: 0.5 },
                hand: { x: 0.60, y: 0.14, z: 0.10 }, zf: 0.8, u: v(0.62, -0.42, 0.66), n: v(-0.3, 0.9, 0.3), free: { x: -0.44, y: 0.54, z: 1.18 }, thr: 0, pR: v(0.6, -0.5, -0.6), pF: v(-0.2, -0.1, -0.97) })],
    // CONTACT out in front, the face a little open; the right foot has left the ground
    [0, K({ pY: 16, tY: 18, lean: 14, tilt: 5, drop: 0.08, sx: 0.02, sy: 0.20, fL: { x: -0.02, y: 0.40, yaw: 20 }, fR: { x: 0.20, y: 0.0, yaw: 36, heel: 1, lift: 0.04 },
            hand: { x: 0.52, y: 0.62, z: 0 }, zf: 1, u: v(0.85, 0.30, 0.25), n: v(-0.15, 0.96, 0.22), free: { x: -0.62, y: 0.46, z: 1.14 }, thr: 0, pR: v(0.6, -0.4, -0.7), pF: v(-0.45, -0.3, -0.84) })],
    // the slap: the head comes through, the right leg swings behind the left
    [0.08, K({ pY: 12, tY: 4, lean: 14, tilt: 4, drop: 0.08, sx: -0.02, sy: 0.25, fL: { x: -0.02, y: 0.40, yaw: 18 }, fR: { x: -0.06, y: 0.02, yaw: 30, heel: 1, lift: 0.05 },
               hand: { x: 0.26, y: 0.78, z: -0.03 }, zf: 1, u: v(0.10, 0.96, 0.05), n: v(-0.85, 0.35, 0.25), free: { x: -0.66, y: 0.42, z: 1.12 }, thr: 0, pR: v(0.6, -0.3, -0.75), pF: v(-0.45, -0.3, -0.84) })],
    [0.20, K({ pY: 10, tY: -6, lean: 12, tilt: 2, drop: 0.075, sx: -0.05, sy: 0.27, fL: { x: -0.02, y: 0.40, yaw: 14 }, fR: { x: -0.32, y: 0.0, yaw: 24, heel: 0.9 },
               hand: { x: 0.06, y: 0.66, z: 1.06 }, zf: 0.2, u: v(-0.40, 0.72, 0.55), n: v(-0.75, -0.2, 0.5), free: { x: -0.68, y: 0.38, z: 1.08 }, thr: 0, pR: v(0.6, -0.3, -0.75), pF: v(-0.45, -0.3, -0.84) })],
    // short finish: racket upright in front of the far shoulder, still on the front leg
    [0.38, K({ pY: 6, tY: -8, lean: 11, tilt: 1, drop: 0.07, sx: -0.05, sy: 0.27, fL: { x: -0.02, y: 0.40, yaw: 10 }, fR: { x: -0.32, y: 0.02, yaw: 20, heel: 1 },
               hand: { x: -0.06, y: 0.60, z: 1.20 }, u: v(-0.10, 0.25, 0.96), n: v(-0.95, 0.1, 0), free: { x: -0.64, y: 0.40, z: 1.04 }, thr: 0, pR: v(0.6, -0.3, -0.75), pF: v(-0.45, -0.3, -0.84) })],
    // the right foot comes round, then the left steps out: a wide base again
    [0.58, K({ pY: 4, tY: -2, lean: 12, drop: 0.06, sx: 0.0, sy: 0.22, fL: { x: -0.06, y: 0.38, yaw: 4 }, fR: { x: 0.08, y: 0.10, yaw: 12, heel: 0.7, lift: 0.06 },
               hand: { x: 0.02, y: 0.50, z: 1.14 }, u: v(0.0, 0.45, 0.89), n: v(1, 0, 0), free: { x: -0.40, y: 0.44, z: 1.08 }, thr: 0.2, pR: v(0.65, -0.35, -0.68) })],
    [0.76, K({ pY: 2, tY: 0, lean: 13, drop: 0.055, sx: 0.02, sy: 0.12, fL: { x: -0.16, y: 0.22, yaw: -4, heel: 0.6, lift: 0.04 }, fR: { x: 0.29, y: 0.10, yaw: 10 },
               hand: { x: 0.08, y: 0.42, z: 1.05 }, u: v(0.1, 0.52, 0.85), n: v(0.98, 0, 0), free: { x: -0.06, y: 0.44, z: 1.14 }, thr: 0.8 })],
    [0.95, K({})],
  ];
  const BH_VOLLEY = [
    [-1.10, K({})],
    [-0.52, K({ pY: -4, tY: -8, lean: 14, drop: 0.055, fL: { x: -0.32, y: 0, yaw: -12 }, fR: { x: 0.32, y: 0.02, yaw: 8 }, hand: { x: 0.04, y: 0.40, z: 1.15 }, u: v(-0.08, 0.35, 0.93), free: { x: 0, y: 0.42, z: 1.24 }, thr: 1 })],
    // the turn: racket head up by the left shoulder, free hand on the throat, knees bent
    [-0.30, K({ pY: -30, tY: -52, lean: 12, tilt: -2, drop: 0.075, sx: -0.04, sy: 0.02, fL: { x: -0.32, y: -0.06, yaw: -42 }, fR: { x: 0.18, y: 0.18, yaw: -18, heel: 0.6, lift: 0.04 },
                hand: { x: -0.20, y: 0.36, z: 1.32 }, zf: 0.2, u: v(-0.30, -0.05, 0.95), n: v(0.2, 0.9, 0.3), free: { x: -0.20, y: 0.30, z: 1.36 }, thr: 1, pR: v(0.2, 0, -0.98), pF: v(-0.8, -0.2, -0.55) })],
    // the right foot steps across in front; the racket head lies back over the left shoulder
    [-0.13, K({ pY: -38, tY: -62, lean: 13, tilt: -1, drop: 0.085, sx: -0.06, sy: 0.12, fL: { x: -0.30, y: -0.06, yaw: -46, heel: 0.5 }, fR: { x: -0.06, y: 0.42, yaw: -34 },
                hand: { x: -0.40, y: 0.34, z: 0.16 }, zf: 0.8, u: v(-0.55, -0.30, 0.78), n: v(0.1, 0.9, 0.4), free: { x: -0.36, y: 0.16, z: 1.30 }, thr: 0.6, pR: v(0.2, 0, -0.98), pF: v(-0.8, -0.3, -0.5) })],
    // CONTACT in front of the lead shoulder, arm nearly straight, still side-on; the free hand has let go
    [0, K({ pY: -40, tY: -66, lean: 14, tilt: 2, drop: 0.085, sx: -0.05, sy: 0.20, fL: { x: -0.24, y: -0.04, yaw: -46, heel: 1 }, fR: { x: -0.06, y: 0.42, yaw: -34 },
            hand: { x: -0.50, y: 0.64, z: 0 }, zf: 1, u: v(-0.84, 0.32, 0.38), n: v(0.25, 0.92, 0.25), free: { x: -0.36, y: -0.26, z: 1.24 }, thr: 0, pR: v(-0.3, 0, -0.95), pF: v(-0.8, -0.5, -0.35) })],
    // ARMS APART: the head slaps through to the net, the free arm goes straight back; the left leg starts to cross behind
    [0.08, K({ pY: -40, tY: -64, lean: 13, tilt: 2, drop: 0.085, sx: -0.03, sy: 0.25, fL: { x: -0.10, y: -0.08, yaw: -44, heel: 1, lift: 0.04 }, fR: { x: -0.06, y: 0.42, yaw: -34 },
               hand: { x: -0.36, y: 0.82, z: -0.02 }, zf: 1, u: v(-0.22, 0.93, 0.28), n: v(0.92, 0.25, 0.3), free: { x: -0.10, y: -0.46, z: 1.30 }, thr: 0, pR: v(-0.2, 0, -0.95), pF: v(-0.6, -0.7, -0.4) })],
    [0.24, K({ pY: -36, tY: -58, lean: 12, tilt: 1, drop: 0.08, sx: -0.01, sy: 0.27, fL: { x: 0.18, y: -0.14, yaw: -42, heel: 0.9 }, fR: { x: -0.06, y: 0.42, yaw: -32 },
               hand: { x: -0.22, y: 0.86, z: 1.14 }, zf: 0.2, u: v(0.02, 0.88, 0.47), n: v(0.97, -0.1, 0.1), free: { x: 0.02, y: -0.44, z: 1.34 }, thr: 0, pR: v(0, 0, -1), pF: v(-0.6, -0.7, -0.4) })],
    [0.44, K({ pY: -28, tY: -42, lean: 12, tilt: 0, drop: 0.075, sx: 0.0, sy: 0.26, fL: { x: 0.18, y: -0.12, yaw: -38, heel: 1 }, fR: { x: -0.06, y: 0.42, yaw: -26 },
               hand: { x: -0.06, y: 0.78, z: 1.12 }, u: v(0.10, 0.74, 0.66), n: v(0.98, -0.1, 0), free: { x: -0.32, y: -0.34, z: 1.18 }, thr: 0, pR: v(0.2, -0.1, -0.95), pF: v(-0.8, -0.5, -0.4) })],
    // the left foot comes back round, the right follows: a wide base again
    [0.64, K({ pY: -12, tY: -14, lean: 13, drop: 0.065, sx: -0.01, sy: 0.18, fL: { x: -0.14, y: 0.04, yaw: -24, heel: 0.6, lift: 0.07 }, fR: { x: 0.0, y: 0.38, yaw: -12 },
               hand: { x: 0.12, y: 0.56, z: 1.08 }, u: v(0.15, 0.6, 0.78), n: v(0.98, 0, 0), free: { x: -0.40, y: 0.16, z: 1.12 }, thr: 0, pR: v(0.45, -0.2, -0.85), pF: v(-0.85, -0.3, -0.45) })],
    [0.80, K({ pY: -4, tY: -4, lean: 13, drop: 0.055, sy: 0.09, fL: { x: -0.27, y: 0.06, yaw: -12 }, fR: { x: 0.14, y: 0.18, yaw: 0, heel: 0.6, lift: 0.04 },
               hand: { x: 0.11, y: 0.44, z: 1.03 }, u: v(0.13, 0.58, 0.8), n: v(0.98, 0, 0), free: { x: -0.18, y: 0.36, z: 1.12 }, thr: 0.4, pR: v(0.6, -0.3, -0.7) })],
    [0.95, K({})],
  ];

  /* ---------- the kinds ---------- */
  const KINDS = {
    fh: FH, fhLasso: FH_LASSO, bh2: BH2, bh1: BH1, smash: SMASH, smashJump: leapKeys("smashJump"), smashJumpF: leapKeys("smashJumpF"), smashJump2: leapKeys("smashJump2"),
    fhLob: lobOf(FH, 1), bhLob: lobOf(BH2, -1),
    fhPower: FH_POWER, bhPower: BH_POWER, bhPower1: BH1_POWER, fhStretch: FH_STRETCH, bhStretch: BH_STRETCH, fhVolley: FH_VOLLEY, bhVolley: BH_VOLLEY, tweener: TWEENER,
  };
  const sliceCache = {};
  /* opt.form: the pro's id; his own habits (stroke-forms.js) are laid over the shared keys, built once per pro and kind */
  const formCache = {};
  function keysFor(kind, opt = {}) {
    const F = opt.form && root.StrokeForms, f = F && F.of(opt.form, kind);
    if (f) { const key = opt.form + ":" + kind; return formCache[key] || (formCache[key] = F.apply(KINDS[kind], f, /^fh/.test(kind) ? 1 : -1)); }
    if (kind === "slice" || kind === "fhSlice") {
      const c = opt.sliceEnd ?? 4.5, film = kind === "slice" ? FILM_SLICE[opt.film] : null, key = kind + ":" + (film ? opt.film : c);
      if (!sliceCache[key]) {
        // end clock → finish height: 5 o'clock = low (~0.75 m), 3.5 = chest (~1.25 m), between them linear (film: Alcaraz / Federer)
        const z = clamp(0.75 + (5 - c) / 1.5 * 0.5, 0.65, 1.3);
        let ks = SLICE({ c, z });                                   // c as seen on the BACKHAND side: 5 = low across the body, 3.5 = chest high
        if (film) ks = ks.filter(([t]) => t <= 0).concat(film);     // his own finish (FILM_SLICE); up to contact nothing changes
        if (kind === "fhSlice") ks = ks.map(([t, k]) => [t, mirrorKey(k)]);
        sliceCache[key] = ks;
      }
      return sliceCache[key];
    }
    if (kind === "bhPower" && opt.oneHanded) return BH1_POWER;            // the power backhand of a one-hander (strokeFK passes oneHanded)
    return KINDS[kind] || FH;
  }
  /* The same motion on the other side of the body. The ARMS ARE NOT SWAPPED (the right hand still holds the racket), so
     (review Dec 5): each elbow pole keeps pointing to its OWN outer side (a mirrored pole pointed both elbows into the chest,
     even at ready), and the free hand, when it is not on the racket, stays in front of the chest on its own side instead of
     being mirrored across the back (GAME-DESIGN: no film of a forehand slice; STROKES-REPORT.md gaps). */
  function mirrorKey(k) {
    const mx = a => a && Object.assign({}, a, { x: -a.x });
    return Object.assign({}, k, { pY: -k.pY, tY: -k.tY, tilt: -k.tilt, sx: -k.sx, fL: Object.assign({}, mx(k.fR), { yaw: -k.fR.yaw }), fR: Object.assign({}, mx(k.fL), { yaw: -k.fL.yaw }),
      hand: mx(k.hand), u: v(-k.u.x, k.u.y, k.u.z), n: v(-k.n.x, k.n.y, k.n.z), free: k.thr > 0 ? mx(k.free) : FH_SLICE_FREE,
      pR: v(Math.abs(k.pR.x), k.pR.y, k.pR.z), pF: v(-Math.abs(k.pF.x), k.pF.y, k.pF.z), rx: -(k.rx || 0) });
  }

  /* ---------- sampling: Catmull-Rom across keys, then blending two streams ---------- */
  const NUM = ["pY", "tY", "lean", "tilt", "drop", "sx", "sy", "zf", "thr", "two", "rx", "jump"];
  /* THE STRETCH'S EXTRA REACH (ctx.reach, m: the game's p.stretchReach, clamped 0..REACH_MAX). A key with rx ≠ 0 takes rx of it:
     the hand goes out by all of it, the pelvis by half, the lunge foot by 0.8 and the back foot by 0.4 (so the back leg can still
     reach the ground and the stride just gets longer: on clay it nears a split), the
     knees load 0.04 H per metre. Applied to each key BEFORE the spline, so the motion stays C1. GAME-DESIGN. */
  const REACH_MAX = 0.5;
  function applyReach(k, rx, r) {
    const fw = rx > 0 ? "fR" : "fL", bk = rx > 0 ? "fL" : "fR";
    k.hand.x += rx * r; k.sx += 0.5 * rx * r; k.free = Object.assign({}, k.free, { x: k.free.x + 0.5 * rx * r });   // the free arm goes with the body
    k[fw] = Object.assign({}, k[fw], { x: k[fw].x + 0.8 * rx * r }); k[bk] = Object.assign({}, k[bk], { x: k[bk].x + 0.4 * rx * r });
  }
  function cr(a, b, c, d, u) { return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }
  /* A key's hand.z is ABSOLUTE (m at 1.85 m, scaled to the player) when zf = 0, an OFFSET from the contact height when zf = 1,
     and a mix in between. It is resolved to metres BEFORE the spline, so keys of both kinds join smoothly. */
  const resolveZ = (k, ctx) => k.zf >= 0.999 ? ctx.zc + k.hand.z : k.hand.z * ctx.s * (1 - k.zf) + ctx.zc * k.zf;
  function sample(keys, t, ctx = { zc: 1, s: 1 }) {
    const n = keys.length;
    // a very low or very high ball has a longer path from contact to the finish (low → up over the shoulder, high → down across),
    // so the follow-through takes a little longer (GAME-DESIGN; film: +0.08…+0.15 s on waist-high balls)
    const zr = ctx.zc / (ctx.s || 1), warp = 1 + 0.6 * Math.max(0, 0.9 - zr) + 0.8 * Math.max(0, zr - 1.15);
    if (t > 0 && !ctx.noWarp) t /= warp;
    t = clamp(t, keys[0][0], keys[n - 1][0]);
    let k = 0; while (k < n - 2 && t > keys[k + 1][0]) k++;
    const u = clamp((t - keys[k][0]) / (keys[k + 1][0] - keys[k][0]), 0, 1);
    const P = [keys[Math.max(0, k - 1)][1], keys[k][1], keys[k + 1][1], keys[Math.min(n - 1, k + 2)][1]]
      .map(kk => { const o = Object.assign({}, kk, { hand: { x: kk.hand.x, y: kk.hand.y, z: resolveZ(kk, ctx) } });
        if (kk.rx && ctx.reach > 0) applyReach(o, kk.rx, clamp(ctx.reach, 0, REACH_MAX) / (ctx.s || 1)); return o; });
    const out = {};
    for (const f of NUM) out[f] = cr(P[0][f], P[1][f], P[2][f], P[3][f], u);
    const vec = f => v(cr(P[0][f].x, P[1][f].x, P[2][f].x, P[3][f].x, u), cr(P[0][f].y, P[1][f].y, P[2][f].y, P[3][f].y, u), cr(P[0][f].z ?? 0, P[1][f].z ?? 0, P[2][f].z ?? 0, P[3][f].z ?? 0, u));
    for (const f of ["hand", "free", "u", "n", "pR", "pF"]) out[f] = vec(f);
    for (const f of ["fL", "fR"]) out[f] = { x: cr(P[0][f].x, P[1][f].x, P[2][f].x, P[3][f].x, u), y: cr(P[0][f].y, P[1][f].y, P[2][f].y, P[3][f].y, u),
                                              yaw: cr(P[0][f].yaw, P[1][f].yaw, P[2][f].yaw, P[3][f].yaw, u), heel: clamp(cr(P[0][f].heel, P[1][f].heel, P[2][f].heel, P[3][f].heel, u), 0, 1),
                                              lift: Math.max(0, cr(P[0][f].lift || 0, P[1][f].lift || 0, P[2][f].lift || 0, P[3][f].lift || 0, u)) };
    out.jump = Math.max(0, out.jump);
    out.zf = clamp(out.zf, 0, 1); out.thr = clamp(out.thr, 0, 1); out.two = clamp(out.two, 0, 1);
    // elbow swivels: each control key solved on its own, angles unwrapped against the segment's start key, then splined
    const opt = { id: ctx.id, H: (ctx.s || 1) * 1.85, zc: ctx.zc, hand: 1 };   // ctx.id: the pro (required, r2): each key's elbow bend is solved on HIS bones
    // ELBOW BENDS: each control key's arm is solved on its own and its bend direction (shoulder→hand line → elbow, in the
    // thorax frame) is kept. pose() turns the four into angles round THIS frame's shoulder→hand line, measured from key 1,
    // unwraps and splines them. No fixed reference axis, so no pose of the hand can make the elbow side flip.
    const bk = P.map(kk => pose(Object.assign({}, kk, { hand: Object.assign({}, kk.hand), sR: kk.swR != null ? kk.swR * D2R : undefined, sF: kk.swF != null ? kk.swF * D2R : undefined }), opt).angles);
    out.bendR = [{ k: bk.map(a => a.bR), u, w: 1 }]; out.bendF = [{ k: bk.map(a => a.bF), u, w: 1 }];
    return out;
  }
  function mix(a, b, w) {                                     // angle/target blend: still FK afterwards, so bones stay exact
    if (w <= 0) return a; if (w >= 1) return b;
    const o = {};
    for (const f of NUM) o[f] = a[f] + (b[f] - a[f]) * w;
    for (const f of ["u", "n", "pR", "pF"]) o[f] = v(a[f].x + (b[f].x - a[f].x) * w, a[f].y + (b[f].y - a[f].y) * w, a[f].z + (b[f].z - a[f].z) * w);
    /* hands travel AROUND the upper chest, and IN FRONT of it: round a vertical axis through the chest, the hand's bearing turns
       along the arc that never passes behind the back (a forehand backswing turning into a two-handed backhand brings the racket
       across in front, as a player who changes his mind does; the short way round would drag both hands behind the spine and the
       free arm through the chest: Biomechanics Coach review, fix 1). Height and distance from the axis are blended straight. */
    const C = v(0, 0.05, 1.42), BACK = -Math.PI / 2;
    for (const f of ["hand", "free"]) {
      const da = sub(a[f], C), db = sub(b[f], C), ha = Math.hypot(da.x, da.y), hb = Math.hypot(db.x, db.y);
      if (Math.min(ha, hb) < 0.06) { o[f] = v(a[f].x + (b[f].x - a[f].x) * w, a[f].y + (b[f].y - a[f].y) * w, a[f].z + (b[f].z - a[f].z) * w); continue; }
      const za = Math.atan2(da.y, da.x); let dz = Math.atan2(db.y, db.x) - za; dz -= 2 * Math.PI * Math.round(dz / (2 * Math.PI));
      const back = BACK - za - 2 * Math.PI * Math.round((BACK - za) / (2 * Math.PI));       // the bearing of "behind", relative to a
      if (back * dz > 0 && Math.abs(back) < Math.abs(dz)) dz -= 2 * Math.PI * Math.sign(dz); // the short way passes behind: go in front
      const az = za + dz * w, hr = ha + (hb - ha) * w;
      o[f] = v(C.x + Math.cos(az) * hr, C.y + Math.sin(az) * hr, C.z + da.z + (db.z - da.z) * w);
      // the racket turns with the hand round that axis (each stroke's racket is carried to the blended bearing, then blended),
      // so a racket that points back from a backswing still points away from the body when the hand passes in front
      if (f === "hand") {
        const rz = (x, ang) => v(x.x * Math.cos(ang) - x.y * Math.sin(ang), x.x * Math.sin(ang) + x.y * Math.cos(ang), x.z);
        const ra = az - za, rb = az - (za + dz);
        for (const g of ["u", "n"]) { const A = rz(a[g], ra), B = rz(b[g], rb); o[g] = v(A.x + (B.x - A.x) * w, A.y + (B.y - A.y) * w, A.z + (B.z - A.z) * w); }
      }
    }
    for (const f of ["fL", "fR"]) o[f] = { x: a[f].x + (b[f].x - a[f].x) * w, y: a[f].y + (b[f].y - a[f].y) * w, yaw: a[f].yaw + (b[f].yaw - a[f].yaw) * w, heel: a[f].heel + (b[f].heel - a[f].heel) * w,
                                         lift: (a[f].lift || 0) + ((b[f].lift || 0) - (a[f].lift || 0)) * w };
    for (const f of ["bendR", "bendF"]) if (a[f] && b[f]) o[f] = a[f].map(t => Object.assign({}, t, { w: t.w * (1 - w) })).concat(b[f].map(t => Object.assign({}, t, { w: t.w * w })));
    return o;
  }

  /* ---------- two-bone IK: exact lengths, smooth pole ---------- */
  /* maxFlex: the joint's flexion limit (knee 137°, elbow 145°, joints.json). A target closer than that allows is pushed out
     along its own line, so the limb never folds past it. The pole is projected off the limb line; where it nearly lines
     up with the limb (where a plain IK would flip the elbow), it eases toward a second pole instead, so the knee/elbow
     plane turns smoothly and never snaps. */
  function ik(A, T, L1, L2, pole, maxFlex = 145, pole2 = v(0, 0, -1), perp = null, softK = 0) {
    let d = sub(T, A), dist = len(d);
    const inner = (180 - maxFlex) * D2R;
    const maxR = (L1 + L2) * 0.999, minR = Math.sqrt(L1 * L1 + L2 * L2 - 2 * L1 * L2 * Math.cos(inner)) + 1e-4;
    const dn = dist > 1e-6 ? mul(d, 1 / dist) : v(0, 0, -1);
    // SOFT REACH: past 90 % of full length the reach eases toward full length instead of hitting it, so an arm or leg never
    // snaps from locked to bent (a hard clamp makes the elbow flex rate infinite right at full stretch). Arms only (softK 0.1):
    // legs keep the hard clamp, because the pelvis height is already set so the feet stay planted
    const soft = Math.max(1e-6, softK * maxR), r0 = maxR - soft;
    const reach = !softK ? clamp(dist, minR, maxR) : dist <= r0 ? Math.max(dist, minR) : maxR - soft * Math.exp(-(dist - r0) / soft), stretched = dist > maxR;
    const T2 = add(A, mul(dn, reach));
    let p;
    if (perp) p = perp;                                        // arms: the elbow direction comes from the swivel angle (below)
    else {
      const off = q0 => sub(q0, mul(dn, dot(q0, dn)));
      const p1 = off(pole), lp = len(p1), k = Math.max(0, Math.min(1, (lp - 0.12) / 0.33)), w2 = 1 - k * k * (3 - 2 * k);
      p = add(p1, mul(off(pole2), w2));                        // a smooth sum: the second pole fades in only where the first fails
      if (len(p) < 1e-5) p = off(v(1, 0, 0));
      p = norm(p);
    }
    const ca = clamp((L1 * L1 + reach * reach - L2 * L2) / (2 * L1 * reach), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const mid = add(A, add(mul(dn, L1 * ca), mul(p, L1 * sa)));
    return { mid, end: T2, stretched, short: Math.max(0, dist - maxR) };
  }
  const flexDeg = (A, B, C) => 180 - Math.acos(clamp(dot(norm(sub(A, B)), norm(sub(C, B))), -1, 1)) / D2R;

  // toe of a foot pitched about the ankle by φ (see FOOT PITCH below): ankle + foot · (dir · cos φ, −sin φ); builds one vector, where the old toe line built four
  const pitchToe = (ankle, F, footL, s) => { const sn = clamp(F.heel * 0.04 * s / footL, -1, 1), cs = Math.sqrt(1 - sn * sn);
    return v(ankle.x + F.dir.x * footL * cs, ankle.y + F.dir.y * footL * cs, ankle.z - footL * sn); };
  /* ---------- the pose ----------
     opts: { id (the pro, required), H (m, required), zc (contact height m), sliceEnd, hand: +1 right-handed / −1 left-handed } → joints in LOCAL metres with
     ANATOMICAL names (a left-hander's racket arm is his left), racket {g, u, n}, angles, act (muscle activation 0..1). */
  function pose(param, opt) {
    if (!(opt && opt.H > 0)) throw new StrokeChainError("NO_H", "StrokeChain.pose: opt.H is required; no default height");
    const B = bodyOf(opt.id), H = opt.H, s = H / 1.85, zc = opt.zc ?? 1.0, hs = opt.hand || 1;   // B: this pro's bone fractions (frozen, no allocation)
    const q = param;
    // pelvis and thorax yaw, with the hard limit on the thorax vs pelvis twist
    const pY = q.pY, tY = clamp(q.tY, pY - LIM.sep, pY + LIM.sep);
    const fyaw = (q.fL.yaw + q.fR.yaw) / 2, pYc = clamp(pY, fyaw - LIM.pelvisFeet, fyaw + LIM.pelvisFeet);
    const pf = fwdOf(pYc), pr = rightOf(pYc), tf = fwdOf(tY), trR = rightOf(tY);
    // feet → ankles (heel up raises the ankle a little and points the foot down)
    const ankH = B.ankleZ * H;
    const foot = f => { const yaw = f.yaw; return { a: v(f.x * s, f.y * s, ankH + 0.06 * s * f.heel + (f.lift || 0) * s), dir: fwdOf(yaw), heel: f.heel }; };
    const FL = foot(q.fL), FR = foot(q.fR);
    // pelvis height: wanted (drop) but never higher than both legs can reach
    const thigh = B.thigh * H, shank = B.shank * H, hipHalf = EST.hipW * H / 2;
    const P0 = v(q.sx * s, q.sy * s, B.hipZ * H - q.drop * H);
    const hipL0 = add(P0, mul(pr, -hipHalf)), hipR0 = add(P0, mul(pr, hipHalf));
    const maxZ = (hip, an) => { const dxy = Math.hypot(hip.x - an.a.x, hip.y - an.a.y), Lm = (thigh + shank) * 0.995; return an.a.z + Math.sqrt(Math.max(0, Lm * Lm - dxy * dxy)); };
    const pz = Math.min(P0.z, maxZ(hipL0, FL), maxZ(hipR0, FR));
    const P = v(P0.x, P0.y, pz), hipL = add(P, mul(pr, -hipHalf)), hipR = add(P, mul(pr, hipHalf));
    // trunk: lean forward along the thorax facing, tilt sideways (racket shoulder lower for + tilt)
    const lean = q.lean * D2R, tilt = q.tilt * D2R, up = v(0, 0, 1);
    const spine = norm(add(mul(add(mul(up, Math.cos(lean)), mul(tf, Math.sin(lean))), Math.cos(tilt)), mul(trR, Math.sin(tilt))));
    const trunkL = B.trunk * H;
    const S = add(P, mul(spine, trunkL));
    let ax = sub(trR, mul(spine, dot(trR, spine))); ax = norm(ax);
    const shHalf = EST.shoulderW * H / 2, shR = add(S, mul(ax, shHalf)), shL = add(S, mul(ax, -shHalf));
    const chestF = norm(cross(spine, ax));                     // thorax forward (perpendicular to spine and shoulder line)
    const neck = add(S, mul(spine, 0.045 * H)), headC = add(S, mul(spine, 0.115 * H));
    // thorax-frame pole → world
    const poleW = p0 => norm(add(add(mul(ax, p0.x), mul(chestF, p0.y)), mul(spine, p0.z)));
    // legs: knees point along the foot (a little outward), exact thigh/shank
    const legIK = (hip, an, side) => ik(hip, an.a, thigh, shank, norm(add(an.dir, mul(pr, 0.25 * side))), LIM.kneeMax, pf);
    const LL = legIK(hipL, FL, -1), LR = legIK(hipR, FR, 1);
    // racket hand: the grip; its z follows the contact height near contact (zf)
    /* KEEP-OUT: a hand never folds in onto its own shoulder. The racket hand stays ≥ 0.40 m from the racket shoulder, the free
       hand ≥ 0.34 m from its shoulder unless it holds the racket (pros keep the elbow bent ~90° or more open through a swing).
       The target is pushed straight out from the shoulder, so the push is as smooth as the path. ESTIMATED from the film's
       backswing and finish frames (STROKES-REPORT.md); GAME-DESIGN radius. */
    const keepOut = (sh, T, r) => { const d0 = sub(T, sh), l = len(d0); return l >= r ? T : add(sh, mul(l > 1e-6 ? mul(d0, 1 / l) : chestF, r)); };
    /* HAND OUT OF THE CHEST: a hand target inside the chest (plus 4 cm for the hand and forearm) is pushed straight out from the
       spine in the chest's cross-section, to its surface. A change of mind (forehand ↔ two-handed backhand) moves the free hand
       from in front to the racket handle behind; it now slides round the chest instead of through it. GAME-DESIGN margin. */
    const handOut = T => { const r = sub(T, P), t = dot(r, spine); if (t < -0.05 * H || t > trunkL + 0.03 * H) return T;
      const ra = 0.09 * H + 0.04, rb = 0.06 * H + 0.04, a = dot(r, ax) / ra, b = dot(r, chestF) / rb, rho = Math.hypot(a, b);
      if (rho >= 1) return T; const k = rho > 1e-4 ? 1 / rho : 0, a1 = rho > 1e-4 ? a * k : 0, b1 = rho > 1e-4 ? b * k : 1;
      const e = clamp(Math.min(t + 0.05 * H, trunkL + 0.03 * H - t) / (0.05 * H), 0, 1), ew = e * e * (3 - 2 * e);   // eased at the trunk's ends
      return add(T, mul(add(mul(ax, (a1 - a) * ra), mul(chestF, (b1 - b) * rb)), ew)); };
    const gT = handOut(keepOut(shR, v(q.hand.x * s, q.hand.y * s, q.hand.z), 0.40 * s));   // hand.z is already metres (resolved in sample)
    const L1 = B.upperArm * H, L2 = B.forearm * H + EST.gripFromWrist * H;
    /* ELBOW SWIVEL. The elbow's direction around the shoulder→hand line is an ANGLE measured from a frame built on a
       direction the arm never points (into the chest, behind its midline). That frame is continuous for every reachable
       hand, so the elbow can only turn smoothly: no flips. Each key's pole sets its angle; the angles are splined. */
    const swFrame = (sh, T, ref) => { const dn = norm(sub(T, sh)); const r = norm(sub(ref, mul(dn, dot(ref, dn)))); const e1 = mul(r, -1); return { dn, e1, e2: cross(dn, e1) }; };
    const refR = poleW(v(-0.6, -0.75, -0.25)), refL = poleW(v(0.6, -0.75, -0.25));
    const swOf = (fr, pole) => { const pp = sub(pole, mul(fr.dn, dot(pole, fr.dn))); return Math.atan2(dot(pp, fr.e2), dot(pp, fr.e1)); };
    const swDir = (fr, a) => add(mul(fr.e1, Math.cos(a)), mul(fr.e2, Math.sin(a)));
    const toTh = w0 => v(dot(w0, ax), dot(w0, chestF), dot(w0, spine));          // world → thorax frame
    const TAU = 2 * Math.PI, unwrap = (x, ref) => x + TAU * Math.round((ref - x) / TAU);
    // splined bend (see sample): angles of each key's bend round this frame's shoulder→hand line, from the heaviest term's key 1
    // each key's bend is carried to THIS frame's shoulder→hand line by the smallest rotation (parallel transport), so it never
    // shrinks or flips however far the hand has travelled since that key; then its angle is read and splined
    const rotTo = (a, b, x) => { const k = cross(a, b), c = dot(a, b); if (c < -0.999) return mul(x, -1); return add(add(mul(x, c), cross(k, x)), mul(k, dot(k, x) / (1 + c))); };
    const bendOf = (terms, sh, T) => {
      if (!terms || !terms.length) return null;
      const chestC = sub(S, mul(spine, 0.15 * H));             // the middle of the chest
      const dn = norm(sub(T, sh));
      const tr = kb => { const r = rotTo(poleW(kb.d), dn, poleW(kb.b)); return norm(sub(r, mul(dn, dot(r, dn)))); };
      const top = terms[0];                                    // the outgoing stroke is the reference all through a blend
      const e1 = tr(top.k[1]), e2 = cross(dn, e1);
      const ang = kb => { const p0 = tr(kb); return Math.atan2(dot(p0, e2), dot(p0, e1)); };
      let sum = 0, wsum = 0, ref = 0;
      // OUTWARD, NEVER THROUGH THE BODY: when the elbow must turn a long way (> 0.6 π) between two blended strokes (a change of mind),
      // it goes round the side that doesn't pass the direction pointing into the chest (Biomechanics Coach review, fix 1)
      const inw = (() => { const p0 = sub(sub(chestC, sh), mul(dn, dot(sub(chestC, sh), dn))); return len(p0) > 1e-4 ? Math.atan2(dot(p0, e2), dot(p0, e1)) : null; })();
      const passes = (a0, a1, th) => { const m = unwrap(th, (a0 + a1) / 2); return (m - a0) * (m - a1) < 0; };
      const branch = (from, c) => {
        if (inw == null || Math.abs(c - from) <= 0.6 * Math.PI) return c;
        const alt = c - 2 * Math.PI * Math.sign(c - from);
        return passes(from, c, inw) && !passes(from, alt, inw) ? alt : c;
      };
      // which way round the elbow turns between two keys is decided ONCE, key to key (time-free), so the choice can't flip mid-swing
      const kd = (A, B) => { const dA = poleW(A.d), bA = poleW(A.b), r = rotTo(poleW(B.d), dA, poleW(B.b)), c2 = cross(dA, bA);
                             return Math.atan2(dot(r, c2), dot(r, bA)); };
      for (const t of terms) {
        const [k0, k1, k2, k3] = t.k;
        const a1 = unwrap(ang(k1), ref), a2 = unwrap(ang(k2), a1 + kd(k1, k2)), a0 = unwrap(ang(k0), a1 + kd(k1, k0)), a3 = unwrap(ang(k3), a2 + kd(k2, k3));
        const A = cr(a0, a1, a2, a3, t.u); if (t === top) ref = A;
        sum += branch(ref, unwrap(A, ref)) * t.w; wsum += t.w;
      }
      const a = sum / (wsum || 1);
      return add(mul(e1, Math.cos(a)), mul(e2, Math.sin(a)));
    };
    const bendTh = (sh, mid, T) => { const dn = norm(sub(T, sh)), e = sub(mid, sh); return { b: norm(toTh(sub(e, mul(dn, dot(e, dn))))), d: toTh(dn) }; };
    const frR = swFrame(shR, gT, refR), sR = q.sR != null ? q.sR : swOf(frR, poleW(q.pR));
    /* ELBOW KEEP-OUT (Biomechanics Coach review, fix 1): the upper arm and forearm stay out of the chest, an ellipse from the
       pelvis to the shoulders (half-width 0.09 H, half-depth 0.06 H, ESTIMATED; depth 0 = surface, 1 = spine). If an arm would
       go in deeper than 0.2 (an arm lying on the chest is fine), its elbow turns round the shoulder→hand line, the way that
       leaves the chest, by the smallest angle that clears it. */
    const chestDepth = pt => { const r = sub(pt, P), t = dot(r, spine); if (t < 0 || t > trunkL) return -1;
                               return 1 - Math.hypot(dot(r, ax) / (0.09 * H), dot(r, chestF) / (0.06 * H)); };
    const armDepth = (A, mid, end) => { let m = -1;
      for (let k = 0; k <= 4; k++) { const f = 0.35 + 0.65 * k / 4; m = Math.max(m, chestDepth(add(A, mul(sub(mid, A), f))), chestDepth(add(mid, mul(sub(end, mid), k / 4)))); }
      return m; };
    const armOut = (A, T, perp) => {
      const sol = ik(A, T, L1, L2, null, LIM.elbowMax, null, perp, 0.1);
      if (armDepth(A, sol.mid, sol.end) <= 0.2) return sol;
      const dn = norm(sub(T, A)), e2 = cross(dn, perp), at = d => add(mul(perp, Math.cos(d)), mul(e2, Math.sin(d)));
      const sc = d => { const s2 = ik(A, T, L1, L2, null, LIM.elbowMax, null, at(d), 0.1); return [armDepth(A, s2.mid, s2.end), s2]; };
      const sg = sc(0.05)[0] <= sc(-0.05)[0] ? 1 : -1;          // the way out: where a small turn makes it shallower
      let best = sol;
      for (let k = 1; k <= 36; k++) for (const d of [sg * k * 0.06, -sg * k * 0.06]) { const [dep, s2] = sc(d); if (dep <= 0.2) return s2; }
      return best;
    };
    const AR = armOut(shR, gT, bendOf(q.bendR, shR, gT) || swDir(frR, sR));
    let g = AR.end;
    let u = norm(q.u), n = sub(q.n, mul(u, dot(q.n, u))); n = len(n) < 1e-3 ? norm(cross(u, v(0, 0, 1))) : norm(n);
    // free hand: own target, the racket throat, or the handle (two-handed)
    const throat = add(g, mul(u, 0.26)), handle = add(g, mul(u, 0.085));
    const fT0 = keepOut(shL, v(q.free.x * s, q.free.y * s, q.free.z * s), 0.34 * s);
    const fT1 = add(mul(fT0, 1 - q.thr), mul(throat, q.thr));
    const fT = handOut(add(mul(fT1, 1 - q.two), mul(handle, q.two)));
    const frL = swFrame(shL, fT, refL), sF = q.sF != null ? q.sF : swOf(frL, poleW(q.pF));
    const AF = armOut(shL, fT, bendOf(q.bendF, shL, fT) || swDir(frL, sF));
    // wrists sit EST.gripFromWrist behind the grip, along the forearm
    const wristOf = (el, hand) => add(hand, mul(norm(sub(el, hand)), EST.gripFromWrist * H));
    const J = {
      pelvis: P, hipL, hipR, kneeL: LL.mid, kneeR: LR.mid, ankleL: LL.end, ankleR: LR.end,
      // FOOT PITCH (Player Artist sweep, round 2): the foot is rigid, so it pitches about the ankle by φ, sin φ = heel · 0.04 · s / (foot · H).
      // The toe drops by the same heel · 0.04 · s as before (heel 0..1 = heel up, −sin φ sends the toe down), and ankle→toe stays foot · H.
      toeL: pitchToe(LL.end, FL, B.foot * H, s), toeR: pitchToe(LR.end, FR, B.foot * H, s),
      shoulderMid: S, shoulderR: shR, shoulderL: shL, elbowR: AR.mid, elbowL: AF.mid, wristR: wristOf(AR.mid, g), wristL: wristOf(AF.mid, AF.end), handR: g, handL: AF.end,
      neck, head: headC,
    };
    const angles = { pelvisYaw: pYc, thoraxYaw: tY, sep: tY - pYc, lean: q.lean, tilt: q.tilt,
      kneeL: flexDeg(hipL, LL.mid, LL.end), kneeR: flexDeg(hipR, LR.mid, LR.end), elbowR: flexDeg(shR, AR.mid, g), elbowL: flexDeg(shL, AF.mid, AF.end),
      reachShort: AR.short, clampedSep: tY !== q.tY, clampedPelvis: pYc !== pY, sR, sF,
      bR: bendTh(shR, AR.mid, gT), bF: bendTh(shL, AF.mid, fT) };
    // JUMP: the whole body, racket included, is off the ground by `jump` (the pose above is solved as if he stood)
    if (q.jump > 0) { const up0 = q.jump * s, seen = new Set(); for (const k in J) if (!seen.has(J[k])) { seen.add(J[k]); J[k] = v(J[k].x, J[k].y, J[k].z + up0); } g = v(g.x, g.y, g.z + up0); }
    // mirror for a left-hander: X → −X and swap left/right names (his racket arm is his left)
    if (hs < 0) {
      const mx = a => v(-a.x, a.y, a.z), M = {};
      for (const k in J) M[k] = mx(J[k]);
      const sw = (a, b) => { const t = M[a]; M[a] = M[b]; M[b] = t; };
      for (const [a, b] of [["hipL", "hipR"], ["kneeL", "kneeR"], ["ankleL", "ankleR"], ["toeL", "toeR"], ["shoulderL", "shoulderR"], ["elbowL", "elbowR"], ["wristL", "wristR"], ["handL", "handR"]]) sw(a, b);
      return { J: M, racket: { g: mx(g), u: mx(u), n: mx(n) }, racketSide: "L", angles, lookAt: v(-gT.x, gT.y, gT.z) };
    }
    return { J, racket: { g, u, n }, racketSide: "R", angles, lookAt: gT };
  }

  /* MUSCLE ACTIVATION along the chain (for the viewer and the body's working muscles): each link peaks a little after the
     one below it. Peaks ESTIMATED from the kinetic-chain order and the film's contact / drop / finish times. */
  const CHAIN = [
    { name: "legs",     part: "quads, glutes, calves: push off the ground",          peak: -0.22, width: 0.12 },
    { name: "hips",     part: "obliques, glutes: hips turn first",                   peak: -0.12, width: 0.08 },
    { name: "trunk",    part: "abdominals, obliques, back: chest follows the hips",  peak: -0.07, width: 0.07 },
    { name: "shoulder", part: "pecs, front deltoid: arm comes through",             peak: -0.04, width: 0.05 },
    { name: "elbow",    part: "triceps / biceps: forearm whips",                     peak: -0.02, width: 0.04 },
    { name: "wrist",    part: "forearm pronators, wrist flexors: racket turns over", peak: 0.02,  width: 0.04 },
  ];
  function activation(kind, tau) {
    const shift = kind === "bh2" ? -0.01 : /Power/.test(kind) ? -0.02 : 0;   // a power drive's chain starts a little earlier (bigger backswing; GAME-DESIGN)
    const o = {};
    for (const c of CHAIN) o[c.name] = Math.exp(-(((tau - (c.peak + shift)) / c.width) ** 2));
    if (kind === "slice" || kind === "fhSlice") o.wrist *= 0.3;            // a slice holds the wrist: no pronation
    if (kind === "fhStretch" || kind === "bhStretch") { o.wrist *= 0.4; o.legs = Math.max(o.legs, Math.exp(-(((tau + 0.12) / 0.2) ** 2))); }   // a block off a long lunge (GAME-DESIGN)
    return o;
  }

  /* CHANGE-OF-MIND FADES (used by strokeFK in index.html and by the tests, so both use the same numbers). GAME-DESIGN.
     - fadeFor(a, b): a change of mind before the 0.25 s kind lock cross-fades over 0.25 s; when a power drive or a full stretch
       changes SIDE (forehand ↔ backhand) the body has much further to go (the bigger coil, or a 0.4 m lunge the other way), so
       0.35 s (keeps the joints under 22 m/s × H/1.85).
     - STYLE_SWITCH: the power / stretch style arrives when the kind locks (PowerShots.styleFor at −0.25 s), so a stroke may still
       turn into its own power or stretch variant ON THE SAME SIDE until 0.20 s before contact, cross-fading over 0.25 s (the same as
       any change of mind; it is ~90 % done at contact). strokeFK honours a style only from the lock on, so a power or stretch kind
       never changes side (fadeFor 0.35 covers it anyway if a style ever arrives earlier). */
  const sideOf = k => /^(bh|slice$)/.test(k) ? -1 : 1, isStyle = k => /Power|Stretch|Lasso/.test(k);
  const fadeFor = (a, b) => (isStyle(a) || isStyle(b)) && sideOf(a) !== sideOf(b) ? 0.35 : 0.25;
  const STYLE_SWITCH = Object.freeze({ until: -0.20, fade: 0.25 });
  const styleSwitchOk = (from, to, tau) => tau < STYLE_SWITCH.until && isStyle(to) && sideOf(from) === sideOf(to);

  root.StrokeChain = { API: 2, fadeFor, STYLE_SWITCH, styleSwitchOk, sideOf, keysFor, sliceFilm, sample, resolveZ, mix, pose, bodyOf, BODY_KEYS, StrokeChainError, activation, CHAIN, KINDS: Object.keys(KINDS).concat(["slice", "fhSlice"]), LIM, W, EST, flexDeg, REACH_MAX };
})(typeof window !== "undefined" ? window : globalThis);
