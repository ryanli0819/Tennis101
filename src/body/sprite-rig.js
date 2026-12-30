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
  const HEEL_UP = 24 * Math.PI / 180;                                   // ESTIMATED: how far the shin leans over a flat foot before the heel lifts
  const FOOT_PITCH_MAX = 60 * Math.PI / 180;                            // GAME-DESIGN: a heel kick seen from behind tips the foot up to 60 deg

  /* ---- POOLED STORAGE (r2 fix 3): every vector, array and result object solve() uses is made ONCE per slot and written in place.
     A slot belongs to one caller key (o.tag, else o.id): drawPlayer passes tag = the player index, so each of the 2 players has its own
     slot and its drawn joints stay valid until that player's next solve. In steady state (the same keys every frame) solve() makes no
     new objects: no literals, no closures, no .map/.push growth. */
  const V = () => ({ x: 0, y: 0, z: 0 });
  const set = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; };
  const cp = (o, a) => { o.x = a.x; o.y = a.y; o.z = a.z; return o; };
  const addI = (o, a, b) => set(o, a.x + b.x, a.y + b.y, a.z + b.z);
  const subI = (o, a, b) => set(o, a.x - b.x, a.y - b.y, a.z - b.z);
  const mulI = (o, a, s) => set(o, a.x * s, a.y * s, a.z * s);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const len = a => Math.hypot(a.x, a.y, a.z);
  const normI = (o, a, fb) => { const l = len(a); return l > 1e-9 ? mulI(o, a, 1 / l) : cp(o, fb); };
  const mixI = (o, a, b, w) => (w <= 0 ? cp(o, a) : w >= 1 ? cp(o, b) : set(o, a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w, a.z + (b.z - a.z) * w));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const UP = Object.freeze(set(V(), 0, 0, 1)), DOWN = Object.freeze(set(V(), 0, 0, -1)), X1 = Object.freeze(set(V(), 1, 0, 0));

  function makeSlot() {
    const S = { out: null, K: { mid: V(), end: V(), short: 0, pushed: 0 } };
    const names = ["d", "dn", "m1", "m2", "p", "fp", "fn", "fT", "eT", "fH", "eH", "ankS0", "ankS1", "hipOff0", "hipOff1", "pelS", "spineS", "smS", "eS",
      "shRS", "shFS", "freeS", "pel", "spine", "sm", "tmp1", "tmp2", "tmp3", "shR", "shF", "poleS", "tgt", "poleC", "pole", "dS", "dC", "tR", "tF", "elMid", "elHand", "dN",
      "hipK", "poleL", "shin", "dA", "ikd", "ikdn", "ikp", "ikfp", "ikfn"];
    for (const n of names) S[n] = V();
    S.ankS = [S.ankS0, S.ankS1]; S.hipOffS = [S.hipOff0, S.hipOff1];
    const arm = () => ({ shoulder: V(), elbow: V(), wrist: V(), hand: V() });
    S.out = { id: null, H: 0, pelvis: V(), shoulderMid: V(), hip: [V(), V()], knee: [V(), V()], ankle: [V(), V()], toe: [V(), V()], sole: [V(), V()],
      racket: arm(), free: arm(), nose: V(), headTop: V(), racketShift: V(), short: { leg: 0, racketArm: 0, freeArm: 0 }, fw: 0, legW: 0, fwdH: V() };
    S.freeDefault = { mode: "swing", dir: 0, up: 0, arm: 0 };
    const o = S.out; S.hopList = [o.pelvis, o.shoulderMid, o.nose, o.headTop, o.racket.shoulder, o.racket.elbow, o.racket.wrist, o.racket.hand, o.free.shoulder, o.free.elbow, o.free.wrist, o.free.hand,
      o.hip[0], o.hip[1], o.knee[0], o.knee[1], o.ankle[0], o.ankle[1], o.toe[0], o.toe[1], o.sole[0], o.sole[1]];
    return S;
  }
  const SLOTS = new Map();
  function slotFor(key) { let s = SLOTS.get(key); if (!s) { s = makeSlot(); SLOTS.set(key, s); } return s; }

  /* two-bone IK, exact lengths (as r1): A root, T target, pole = where the middle joint points. Writes mid into K.mid, end into K.end and
     K.short / K.pushed. A target farther than L1 + L2 (or nearer than the flexion limit allows) is moved along its own line.
     fold (legs): the middle joint may only sit on the + side of fold. */
  const offI = (o, q, dn) => { const t = dot(q, dn); return set(o, q.x - dn.x * t, q.y - dn.y * t, q.z - dn.z * t); };   // q's part perpendicular to dn
  function ikInto(S, K, A, T, L1, L2, pole, maxFlexDeg, pole2, fold) {
    const d = subI(S.ikd, T, A), dist = len(d), dn = dist > 1e-9 ? mulI(S.ikdn, d, 1 / dist) : cp(S.ikdn, DOWN);
    const inner = (180 - maxFlexDeg) * Math.PI / 180;
    const maxR = (L1 + L2) * 0.999, minR = Math.sqrt(L1 * L1 + L2 * L2 - 2 * L1 * L2 * Math.cos(inner)) + 1e-4;
    const r = clamp(dist, minR, maxR), end = addI(K.end, A, mulI(S.m1, dn, r));
    // off(q) = q - dn * dot(q, dn)
    let p = offI(S.ikp, pole, dn); if (len(p) < 1e-4 && pole2) p = offI(S.ikp, pole2, dn); if (len(p) < 1e-4) p = offI(S.ikp, X1, dn); p = normI(S.ikp, p, UP);
    if (fold) { const fp = offI(S.ikfp, fold, dn), fl = len(fp);       // a knee folds forward only: drop any backward part of the pole (a foot far behind him)
      if (fl > 1e-4) { const fn = mulI(S.ikfn, fp, 1 / fl), b = dot(p, fn); if (b < 0) { p = subI(S.ikp, p, mulI(S.m2, fn, b)); p = len(p) < 1e-4 ? cp(S.ikp, fn) : normI(S.ikp, p, UP); } } }
    const ca = clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1), sa = Math.sqrt(1 - ca * ca);
    addI(K.mid, A, addI(S.m1, mulI(S.m1, dn, L1 * ca), mulI(S.m2, p, L1 * sa)));
    K.short = Math.max(0, dist - maxR); K.pushed = Math.max(0, minR - dist);
    return K;
  }
  /* public ik (as r1): same maths, returns a fresh { mid, end, short, pushed }. Not used by solve(). */
  function ik(A, T, L1, L2, pole, maxFlexDeg, pole2, fold) {
    const S = slotFor("__ik"), K = ikInto(S, { mid: V(), end: V(), short: 0, pushed: 0 }, A, T, L1, L2, pole, maxFlexDeg, pole2, fold);
    return K;
  }
  // yaw -1..1 (screen sense, + = toward screen right) -> angle whose cosine is the jersey's narrowing tw = 1 - 0.36 |yaw| (drawPlayer)
  const yawAngle = yaw => Math.sign(yaw) * Math.acos(clamp(1 - 0.36 * Math.abs(yaw), -1, 1));
  // forward and screen-right of a body turned by angle a; R = +1 near end (faces +y, away from the camera), -1 far end
  const fwdOfI = (o, a, R) => set(o, Math.sin(a), R * Math.cos(a), 0), rightOfI = (o, a, R) => set(o, Math.cos(a), -R * Math.sin(a), 0);

  /* solve(o) -> world joints (court metres); the returned object is this key's slot (reused next frame, see POOLED STORAGE). o:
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
    const S = slotFor(o.tag != null ? o.tag : o.id), O = S.out;
    const Wd = SPRITE_W * o.build * H, fw = clamp(o.fw || 0, 0, 1), legW = clamp(o.legW || 0, 0, 1), fk = fw > 0 || legW > 0 ? o.fk : null, fb = fw * (1 - clamp(o.low || 0, 0, 1));   // low (0..1): deep in a slide the body keeps its own height and lean, only the arms follow the stroke
    const hb = o.hipW != null ? o.hipW : fb;                // hipW: the stroke's share of the hips' turn; on the run the hips stay with the legs
    const thigh = B.thigh * H, shank = B.shank * H, trunk = B.trunk * H, upper = B.upperArm * H, fore = B.forearm * H, footL = B.foot * H;
    const grip = SC.EST.gripFromWrist * H, ankZ = B.ankleZ * H, lean = A.lean || 0;
    const aT = yawAngle(o.yawT || 0), aH = o.hipA != null ? o.hipA : yawAngle(o.yawH || 0);   // hipA: the hips' own turn in radians (a side run turns them further than the shoulders)
    const fT = fwdOfI(S.fT, aT, R), eT = rightOfI(S.eT, aT, R), fH = fwdOfI(S.fH, aH, R), eH = rightOfI(S.eH, aH, R);
    const drop = (A.crouch || 0) + (o.crouchX || 0) - (A.bob || 0);
    // ---- the sprite's own targets ----
    for (let k = 0; k < 2; k++) { const f = A.feet[k]; set(S.ankS[k], o.x + f.dx * Wd + 0.1 * lean * H, o.y + (f.dy || 0) * H, ankZ + (f.lift || 0) * H);
      mulI(S.hipOffS[k], eH, (k ? 1 : -1) * HIP_HALF * Wd); }
    let pz = B.hipZ * H - drop * H;
    for (let k = 0; k < 2; k++) {                           // never higher than both legs reach (feet stay where the cycle put them)
      const an = S.ankS[k], Lm = (thigh + shank) * 0.995;
      const dxy = Math.hypot(o.x + 0.3 * lean * H + S.hipOffS[k].x - an.x, o.y + S.hipOffS[k].y - an.y); if (dxy < Lm) pz = Math.min(pz, an.z + Math.sqrt(Lm * Lm - dxy * dxy));
    }
    const pelS = set(S.pelS, o.x + 0.3 * lean * H, o.y, pz);
    const ct = clamp((trunk - (A.bend || 0) * H) / trunk, 0.3, 1), st = Math.sqrt(1 - ct * ct);   // bend: the chest tips forward, trunk length kept
    const spineS = normI(S.spineS, addI(S.tmp1, addI(S.tmp1, mulI(S.tmp2, UP, ct), mulI(S.tmp3, fT, st)), mulI(S.tmp2, eT, 0.7 * lean * H / trunk)), UP);
    const smS = addI(S.smS, pelS, mulI(S.tmp1, spineS, trunk));
    const eS = normI(S.eS, subI(S.tmp1, eT, mulI(S.tmp2, spineS, dot(eT, spineS))), eT), shHalf = SHOULDER_HALF * Wd, tilt = (o.tilt || 0) * H;
    const shRS = addI(S.shRS, addI(S.tmp1, smS, mulI(S.tmp2, eS, RH * shHalf)), set(S.tmp3, 0, 0, -tilt));
    const shFS = addI(S.shFS, addI(S.tmp1, smS, mulI(S.tmp2, eS, -RH * shHalf)), set(S.tmp3, 0, 0, tilt));
    // free hand (sprite): two hands on the handle, a hand on the throat, or the arm swinging with the legs (GAME-DESIGN offsets, H / width units)
    const fr = o.free || S.freeDefault;
    let freeS;
    const held = fr.mode === "two" || fr.mode === "throat", hw = fr.w == null ? (held ? 1 : 0) : fr.w;      // w: how far the hand is on the racket (0 = swinging, 1 = holding), so it never leaves it in one frame
    if (hw >= 1 && fr.point) freeS = fr.point;
    else { const a = fr.arm || 0, sd = fr.dir || 0, su = fr.up || 0;
      freeS = addI(S.freeS, shFS, set(S.tmp1, (-RH * 0.25 * (1 - 0.36 * Math.abs(o.yawT || 0)) + sd * a * 0.55) * Wd, su * a * 0.12 * H, -(0.28 + 0.05 * a - 0.04 * Math.abs(sd * a)) * H)); if (hw > 0 && fr.point) freeS = mixI(S.freeS, freeS, fr.point, hw); }
    // ---- blend with the stroke chain in 3D (end points, offsets and poles), then re-solve ----
    const J = fk ? fk.J : null, rA = fk ? fk.racketArm : null, fA = fk ? fk.freeArm : null;
    const pel = J ? mixI(S.pel, pelS, J.pelvis, fb) : cp(S.pel, pelS);
    const spine = normI(S.spine, subI(S.tmp1, J ? mixI(S.tmp2, smS, J.shoulderMid, fb) : smS, pel), UP), sm = addI(S.sm, pel, mulI(S.tmp1, spine, trunk));
    const shR = J ? addI(S.shR, sm, mixI(S.tmp3, subI(S.tmp1, shRS, smS), subI(S.tmp2, J["shoulder" + rA], J.shoulderMid), fw)) : addI(S.shR, sm, subI(S.tmp1, shRS, smS));
    const shF = J ? addI(S.shF, sm, mixI(S.tmp3, subI(S.tmp1, shFS, smS), subI(S.tmp2, J["shoulder" + fA], J.shoulderMid), fw)) : addI(S.shF, sm, subI(S.tmp1, shFS, smS));
    let legShort = 0;
    for (let k = 0; k < 2; k++) {
      const kn = A.knees && A.knees[k], knx = kn ? kn.dx : 0, kny = kn ? (kn.dy || 0) : 0;
      const n = (k ? 1 : -1) * R > 0 ? "R" : "L";           // screen side k -> his anatomical side
      const tgt = J && legW > 0 ? mixI(S.tgt, S.ankS[k], J["ankle" + n], legW) : cp(S.tgt, S.ankS[k]);
      const hipP = addI(S.tmp1, pel, J ? mixI(S.tmp3, S.hipOffS[k], subI(S.tmp2, J["hip" + n], J.pelvis), hb) : S.hipOffS[k]);
      if (A.obliquity) hipP.z += (k ? -1 : 1) * A.obliquity * HIP_HALF * Wd;   // walk gait only: pelvic drop, ±4° (Perry). 0 / absent on every match frame, so the hip is unchanged.
      cp(S.hipK, hipP);
      /* THE KNEE'S WAY FORWARD goes round with the leg: forward under a hanging leg, down under a leg straight behind him (a slide), up over one straight
         ahead. With "forward" alone a leg far behind has no direction left and its knee flipped over in one frame. + extra knee drive (run cycle: widths, + screen right / heights, + farther = +y) */
      const lg = normI(S.shin, subI(S.shin, tgt, S.hipK), DOWN), poleS = normI(S.poleS, set(S.tmp3, fH.x * (0.35 - lg.z) + knx * 0.5, fH.y * (0.35 - lg.z) + kny, lg.x * fH.x + lg.y * fH.y), fH);
      const poleC = J && legW > 0 ? normI(S.poleC, subI(S.tmp1, J["knee" + n], mulI(S.tmp2, addI(S.tmp3, J["hip" + n], J["ankle" + n]), 0.5)), fH) : poleS;
      normI(S.poleL, mixI(S.tmp3, poleS, poleC, legW), fH);
      let K = ikInto(S, S.K, S.hipK, tgt, thigh, shank, S.poleL, SC.LIM.kneeMax, fH, fH);
      /* THE FOOT FOLLOWS ITS SHIN (Dec 29; it stayed level in the air and folded up to the shin, up to 87 deg). Planted: flat, and once the shin leans more
         than HEEL_UP over it the heel comes up while the ball stays down. In the air: square to the shin, toes a little down. */
      const f = A.feet[k], air = clamp((f.lift || 0) / 0.05, 0, 1), airW = air * air * (3 - 2 * air), gaitFoot = A.obliquity != null;
      let ph = (f.sole || 0) * FOOT_PITCH_MAX;
      if (!gaitFoot && airW < 1) { const sh = normI(S.tmp2, subI(S.tmp1, K.end, K.mid), DOWN), up = Math.asin(clamp(-dot(fH, sh), -1, 1)), ov = up - ph - HEEL_UP;
        if (ov > -0.12) { const e = ov > 0.12 ? ov : (ov + 0.12) * (ov + 0.12) / 0.48, was = ph; ph = Math.min(1.1, ph + e * 1.25); tgt.z += (Math.sin(ph) - Math.sin(was)) * 0.72 * footL * (1 - airW) * (1 - legW); K = ikInto(S, S.K, S.hipK, tgt, thigh, shank, S.poleL, SC.LIM.kneeMax, fH, fH); } }
      cp(O.hip[k], S.hipK); cp(O.knee[k], K.mid); cp(O.ankle[k], K.end); legShort = Math.max(legShort, K.short);
      const dS = normI(S.dS, addI(S.tmp2, mulI(S.tmp3, fH, Math.cos(ph)), set(S.tmp1, 0, 0, -Math.sin(ph))), fH);   // a heel kicked up behind: toes down, the sole faces back
      if (!gaitFoot && airW > 0) { const sh = normI(S.shin, subI(S.tmp1, K.end, K.mid), DOWN), fk0 = offI(S.tmp3, fH, sh), fl = len(fk0);
        if (fl > 0.05) { const down = 0.22 + 0.5 * (f.sole || 0); normI(S.dA, addI(S.tmp1, mulI(S.tmp2, fk0, Math.cos(down) / fl), mulI(S.dN, sh, Math.sin(down))), fH); normI(dS, mixI(S.tmp1, dS, S.dA, airW), fH); } }
      const dC = J && legW > 0 && J["toe" + n] ? normI(S.dC, subI(S.tmp1, J["toe" + n], J["ankle" + n]), fH) : dS;
      addI(O.toe[k], K.end, mulI(S.tmp1, normI(S.tmp2, mixI(S.tmp3, dS, dC, legW), fH), footL));
      set(O.sole[k], K.end.x, K.end.y, Math.max(0, K.end.z - ankZ));
    }
    // arms: shoulder -> elbow -> wrist (exact upperArm, forearm); the grip sits gripFromWrist past the wrist along the forearm
    const tR = J ? mixI(S.tR, o.grip, J["hand" + rA], fw) : cp(S.tR, o.grip), tF = J ? mixI(S.tF, freeS, J["hand" + fA], fw) : cp(S.tF, freeS);
    armIK(S, O.racket, shR, tR, RH, J, rA, upper, fore, grip, fw, eS, fT, true);
    armIK(S, O.free, shF, tF, -RH, J, fA, upper, fore, grip, fw, eS, fT, false);
    // head: the neck rises from the shoulder middle (upright for the sprite, along the chain's spine as it blends in)
    const dN = normI(S.dN, J ? mixI(S.tmp1, UP, spine, fw) : UP, UP);
    addI(O.nose, sm, mulI(S.tmp1, dN, B.headNeck * H)); addI(O.headTop, sm, mulI(S.tmp1, dN, (1 - B.shoulderZ) * H));
    cp(O.pelvis, pel); cp(O.shoulderMid, sm); cp(O.fwdH, fH);
    const hop = o.hop || 0;
    if (hop) { const L = S.hopList; for (let j = 0; j < L.length; j++) L[j].z += hop; }
    O.id = o.id; O.H = H; O.fw = fw; O.legW = legW;
    set(O.racketShift, O.racket.hand.x - o.grip.x, O.racket.hand.y - o.grip.y, O.racket.hand.z - o.grip.z);
    O.short.leg = legShort; O.short.racketArm = S.armShortR; O.short.freeArm = S.armShortF;
    SR.last[o.tag != null ? o.tag : o.id] = O;
    return O;
  }
  // arms: as r1's armIK, written into OA = { shoulder, elbow, wrist, hand }
  function armIK(S, OA, sh, T, out, J, armName, upper, fore, grip, fw, eS, fT, isRacket) {
    const poleS = normI(S.poleS, addI(S.tmp1, addI(S.tmp1, mulI(S.tmp2, eS, out), mulI(S.tmp3, fT, -0.35)), set(S.tmp2, 0, 0, -0.35)), eS);
    let poleC = poleS;
    if (J) { const mid = J["elbow" + armName], sj = J["shoulder" + armName], hj = J["hand" + armName];
      poleC = normI(S.poleC, subI(S.tmp1, mid, mulI(S.tmp2, addI(S.tmp3, sj, hj), 0.5)), poleS); }
    const K = ikInto(S, S.K, sh, T, upper, fore + grip, J ? normI(S.pole, mixI(S.tmp3, poleS, poleC, fw), poleS) : poleS, SC.LIM.elbowMax, DOWN);
    const dn = normI(S.dn, subI(S.tmp1, K.end, K.mid), DOWN);
    cp(OA.shoulder, sh); cp(OA.elbow, K.mid); addI(OA.wrist, K.mid, mulI(S.tmp1, dn, fore)); cp(OA.hand, K.end);
    if (isRacket) S.armShortR = K.short; else S.armShortF = K.short;
  }
  /* bones of a solved figure, metres (for tests and the error sweep) */
  function boneLengths(r) {
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), o = {};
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
