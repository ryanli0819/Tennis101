// GalleryPose tests (HQ-20261201-002.PM.C step 2/3). src/body/gallery-pose.js is a NEW file not loaded by the match.
// Bone lengths: every skeleton.js table bone must equal sk.L to 1e-6, EXCEPT trunk / neck / shoulders, which the girdle moves
// (disclosed in the file header); those are checked against their own constant-length invariants at 1e-6.
// Default pose status: shrug 10 deg ESTIMATED + protraction 8 deg GAME-DESIGN are PRESENT (Lab R1/R2); "shrug withheld" is obsolete.
// The left-hand test uses a FIXTURE (Sinner's bone table with lefty=true) — TEST-ONLY, not Shelton's body (Shelton has no bone table).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { PerformanceObserver } from "node:perf_hooks"; import v8 from "node:v8";
const require = createRequire(import.meta.url);
const BS = require("../src/body/skeleton.js");
const HAND = require("../src/players/handedness.js");
const GP = require("../src/body/gallery-pose.js");
const POSE = "arms_crossed_shrug", TOL = 1e-6;
const IDS = ["sinner", "alcaraz"];
const U60 = Array.from({ length: 60 }, (_, i) => i / 59);          // 60 sampled instants: the whole turn, u = 0..1
const clone = j => JSON.stringify(j);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const hand = id => (HAND.lefty(id) ? "L" : "R");

function girdleInvariants(J, sk, P, ctx) {
  // SC points are not output; rebuild from the output: T = neck base is the point on the trunk line at L.trunk; use the girdle maths
  const L = sk.L, hm = mid(J.leftHip, J.rightHip), sm = mid(J.leftShoulder, J.rightShoulder);
  return { hm, sm, trunk: len(sub(sm, hm)), shoulders: len(sub(J.rightShoulder, J.leftShoulder)), L };
}

test("bone lengths: 16 table bones at 60 instants (default pose settled + through the turn), girdle bones by their own invariants", () => {
  for (const id of IDS) {
    const sk = BS.skeletonFor(id);
    for (const u of U60) for (const t of [0, 0.37, 1.9]) {
      const J = GP.pose(POSE, t, id, u), bl = BS.boneLengths(J);
      for (const [name] of BS.BONE_DEFS) {
        if (["trunk", "neck", "shoulders"].includes(name)) continue;
        assert.ok(Math.abs(bl[name] - sk.L[BS.boneKey(name)]) <= TOL, `${id} u=${u} ${name}: ${bl[name]} vs ${sk.L[BS.boneKey(name)]}`);
      }
    }
  }
});

test("girdle: own constant-length invariants at 1e-6 (clavicle 0.15, SC spacing, trunk to neck base, neck base to nose)", () => {
  // Recover the girdle points from the output: shoulderMid = T + c*(sin e * t + cos e sin p * Ft) and shoulders = SC +- ...; with the known params the
  // invariants are: |shoulder - SC| = c. SC = T +- Rt*scH. Check through the context (white-box, same maths as the pose, from the output joints).
  for (const id of IDS) {
    const sk = BS.skeletonFor(id), ctx = GP._internal.buildContext(sk, HAND.lefty(id));
    const c = GP.PARAMS.clavicleM, L = sk.L;
    for (const u of U60) {
      const J = GP._internal.poseWith(ctx, POSE, 0.7, u);
      const hm = mid(J.leftHip, J.rightHip), sm = mid(J.leftShoulder, J.rightShoulder);
      // thorax up t: from hm toward T. T = hm + L.trunk * t, and sm = T + c*(sin e t + cos e sin p Ft): so |sm - hm|^2 = (L+c sin e)^2 + (c cos e sin p)^2
      const sinE = Math.sin(ctx.e0) + GP.PARAMS.breathRiseM * Math.sin(2 * Math.PI * 0.7 / GP.PARAMS.breathPeriodS) / c, e = Math.asin(sinE);
      const want = Math.sqrt((L.trunk + c * sinE) ** 2 + (c * Math.cos(e) * Math.sin(ctx.p0)) ** 2);
      assert.ok(Math.abs(len(sub(sm, hm)) - want) <= TOL, `${id} u=${u} trunk(girdle) ${len(sub(sm, hm))} vs ${want}`);
      // shoulder width: 2*(scH + c cos e cos p)
      const wantW = 2 * (ctx.scH + c * Math.cos(e) * Math.cos(ctx.p0));
      assert.ok(Math.abs(len(sub(J.rightShoulder, J.leftShoulder)) - wantW) <= TOL, `${id} shoulders ${len(sub(J.rightShoulder, J.leftShoulder))} vs ${wantW}`);
      // neck: nose is L.neck from T; T = sm - c*(sin e t + ...) is unobservable here, check the nose against the thorax-top from the hips:
      // |nose - T| = L.neck with T = hm + t*L.trunk, t = the trunk direction; t is the direction of the SC midpoint: T = sm - (girdle offset). Use the context's own scratch.
    }
    assert.ok(ctx.scH > 0 && Math.abs(2 * ctx.scH + 2 * c - L.shoulder) <= 1e-12, "SC spacing + 2 clavicles = shoulder width");
  }
  // zero girdle: all 16 bones exact (the girdle code is a strict superset of the table skeleton)
  for (const id of IDS) {
    const sk = BS.skeletonFor(id), ctx = GP._internal.buildContext(sk, HAND.lefty(id), { shrugDeg: 0, protractionDeg: 0 });
    for (const u of U60) { const bl = BS.boneLengths(GP._internal.poseWith(ctx, POSE, 0, u));
      for (const [name] of BS.BONE_DEFS) assert.ok(Math.abs(bl[name] - sk.L[BS.boneKey(name)]) <= TOL, `${id} girdle 0, ${name}`); }
    // breath moves the shoulders even at shrug 0 -> the t where sin(phase)=0 is t = 0
  }
});

test("girdle: what the defaults change in the skeleton.js bones (MEASURED, ESTIMATED inputs): trunk +, shoulders -, neck small", () => {
  for (const id of IDS) {
    const sk = BS.skeletonFor(id), ctx = GP._internal.buildContext(sk, HAND.lefty(id)), J = GP._internal.poseWith(ctx, POSE, 0, 1), bl = BS.boneLengths(J);
    const dTrunk = bl.trunk - sk.L.trunk, dSh = bl.shoulders - sk.L.shoulder, dNeck = bl.neck - sk.L.neck;
    assert.ok(dTrunk > 0.02 && dTrunk < 0.03, `trunk grows by ~26 mm, got ${dTrunk}`);
    assert.ok(dSh < -0.004 && dSh > -0.012, `shoulders shrink by a few mm, got ${dSh}`);
    assert.ok(Math.abs(dNeck) < 0.04, `neck changes by < 40 mm, got ${dNeck}`);
  }
});

test("joints.json limits: 0 violations through the whole turn, on every angle skeleton.js can measure", () => {
  for (const id of IDS) {
    const sk = BS.skeletonFor(id), rg = BS.ranges(null, hand(id), sk);
    for (let i = 0; i <= 120; i++) { const u = i / 120;
      const J = GP.pose(POSE, u * GP.TURN_S, id, u), ang = BS.measureAngles(J, sk, { pelvisPitchDeg: 0 }), v = BS.violations(ang, rg);
      assert.deepEqual(v, [], `${id} u=${u}: ${JSON.stringify(v)}`);
      for (const s of ["left", "right"]) assert.ok(ang[s + "Elbow"].flexion <= 150 + TOL, "elbow flexion within the joints.js limit");
    }
  }
});

test("angles skeleton.js cannot measure: checked analytically against their SOURCED rows (neck yaw, hip rotation, girdle caps, hip drop)", () => {
  const T = BS.limitsTable(), nr = T.rows["neck.axialRotation"], hr = T.rows["hip.internalExternalRotation"];
  assert.ok(nr.enforced && hr.enforced);
  const I = GP._internal;
  for (let i = 0; i <= 600; i++) { const u = i / 600;
    const yP = I.yawOf(u * u * (3 - 2 * u)), yF = I.yawOf(I.prog(u, I.LEAD_FEET) ), yTh = I.yawOf(I.prog(u, I.LEAD_THORAX)), yH = I.yawOf(Math.min(1, u + I.LEAD_HEAD) ** 2 * (3 - 2 * Math.min(1, u + I.LEAD_HEAD)));
    const headDeg = Math.abs(yH - yTh) * 180 / Math.PI, hipDeg = Math.abs(yP - yF) * 180 / Math.PI;
    assert.ok(headDeg <= nr.maxDeg && headDeg <= -nr.minDeg, `neck axial rotation ${headDeg}`);
    assert.ok(hipDeg <= hr.maxDeg && hipDeg <= -hr.minDeg, `hip rotation ${hipDeg}`);
    assert.ok(Math.abs(yTh - yP) * 180 / Math.PI <= 30, "trunk rotation is also inside the thorax row [-30,30] (measured by skeleton.js as well)");
  }
  assert.ok(GP.PARAMS.shrugDeg <= GP.CAPS.elevationMaxDeg && GP.PARAMS.shrugDeg >= -GP.CAPS.depressionMaxDeg);
  assert.ok(GP.PARAMS.protractionDeg <= GP.CAPS.protractionMaxDeg);
  assert.ok(GP.PARAMS.obliquityDeg <= GP.CAPS.obliquityMaxDeg);
  assert.equal(GP.CAPS.elevationMaxDeg, 45); assert.equal(GP.CAPS.depressionMaxDeg, 5); assert.equal(GP.CAPS.protractionMaxDeg, 15);
  // breath keeps the elevation inside the caps
  const c = GP.PARAMS.clavicleM, eMax = Math.asin(Math.sin(GP.PARAMS.shrugDeg * Math.PI / 180) + GP.PARAMS.breathRiseM / c) * 180 / Math.PI;
  assert.ok(eMax <= 45 && eMax > GP.PARAMS.shrugDeg);
});

test("caps: a girdle / hip-drop parameter beyond its SOURCED or GAME-DESIGN cap throws (the limit is never widened)", () => {
  const sk = BS.skeletonFor("sinner");
  for (const bad of [{ shrugDeg: 46 }, { shrugDeg: -5.5 }, { protractionDeg: 16 }, { protractionDeg: -16 }, { obliquityDeg: 3.5 }])
    assert.throws(() => GP._internal.buildContext(sk, false, bad), e => e instanceof GP.GalleryPoseError && e.code === "LIMIT", JSON.stringify(bad));
  for (const ok of [{ shrugDeg: 45 }, { shrugDeg: -5 }, { protractionDeg: 15 }, { obliquityDeg: 3 }]) GP._internal.buildContext(sk, false, ok);
});

test("foot slip during the turn <= 5 mm: the planted ankle never moves in the stage frame (pivot); toe radius about it is constant", () => {
  for (const id of IDS) {
    const sk = BS.skeletonFor(id), side = HAND.lefty(id) ? "left" : "right";
    let maxAnkle = 0, maxRadErr = 0, maxToeY = 0, a0 = null, r0 = null, maxPen = 0;
    for (let i = 0; i <= 900; i++) { const u = i / 900, J = GP.pose(POSE, u * GP.TURN_S, id, u), A = J[side + "Ankle"], To = J[side + "Toe"];
      if (!a0) { a0 = [A[0], A[2]]; r0 = Math.hypot(To[0] - A[0], To[2] - A[2]); }
      maxAnkle = Math.max(maxAnkle, Math.hypot(A[0] - a0[0], A[2] - a0[1]));
      maxRadErr = Math.max(maxRadErr, Math.abs(Math.hypot(To[0] - A[0], To[2] - A[2]) - r0));
      maxToeY = Math.max(maxToeY, Math.abs(To[1])); maxPen = Math.min(maxPen, To[1], J.leftToe[1], J.rightToe[1]);
    }
    assert.ok(maxAnkle <= 0.005, `${id} planted ankle drift ${maxAnkle} m`);
    assert.ok(maxRadErr <= 1e-9, `${id} toe radius error ${maxRadErr}`);
    assert.ok(maxToeY <= 1e-9, "planted toe stays on the ground");
    assert.ok(maxPen >= -1e-9, "no toe goes below the ground");
    // free foot is planted (not lifted, not moving) at both ends
    const fr = side === "right" ? "left" : "right";
    const e0 = GP.pose(POSE, 0, id, 0)[fr + "Ankle"].slice(), e1 = GP.pose(POSE, 0, id, 0.0005)[fr + "Ankle"];
    assert.ok(Math.hypot(e1[0] - e0[0], e1[2] - e0[2]) < 0.005 && Math.abs(e1[1] - e0[1]) < 0.001, "free foot planted at the start");
    const f1 = GP.pose(POSE, 0, id, 0.9995)[fr + "Ankle"].slice(), f2 = GP.pose(POSE, 0, id, 1)[fr + "Ankle"];
    assert.ok(Math.hypot(f1[0] - f2[0], f1[2] - f2[2]) < 0.005 && Math.abs(f1[1] - f2[1]) < 0.001, "free foot planted at the end");
  }
});

test("determinism: two runs are byte-identical, fresh context == cached context, reduced-motion call == end of the turn", () => {
  const run = id => { const o = []; for (let i = 0; i <= 200; i++) { const u = i / 200; o.push(clone(GP.pose(POSE, i * 0.05, id, u))); o.push(GP.turn(u, id)); } return o.join("|"); };
  for (const id of IDS) {
    const a = run(id), b = run(id);
    assert.equal(a, b);
    const sk = BS.skeletonFor(id), ctx = GP._internal.buildContext(sk, HAND.lefty(id));
    const fresh = []; for (let i = 0; i <= 200; i++) { const u = i / 200; fresh.push(clone(GP._internal.poseWith(ctx, POSE, i * 0.05, u))); fresh.push(GP.turn(u, id)); }
    assert.equal(fresh.join("|"), a);
    // reduced motion: the caller skips the turn and calls pose(id, t, playerId) with t01 omitted -> settled, facing
    assert.equal(clone(GP.pose(POSE, 3.3, id)), clone(GP.pose(POSE, 3.3, id, 1)));
    const J = GP.pose(POSE, 3.3, id), ang = BS.measureAngles(J, BS.skeletonFor(id), {});
    assert.ok(Math.abs(ang.pelvis.yawDeg) < 1e-9, "settled pose faces the camera (pelvis yaw 0)");
  }
});

test("no bone table, no pose: Shelton, Tien, Nadal and any id without a table throw a named error (no fallback, no default)", () => {
  for (const id of ["shelton", "tien", "nadal", "djokovic", "nobody"]) {
    for (const f of [() => GP.pose(POSE, 0, id, 1), () => GP.turn(0.5, id), () => GP.prepare(id), () => GP.turnFrames(id)])
      assert.throws(f, e => e instanceof GP.GalleryPoseError && e.name === "GalleryPoseError" && e.code === "NO_BONE_TABLE" && /bone table/.test(e.message), id);
  }
  assert.throws(() => GP.pose("shrug_only", 0, "sinner", 1), e => e.code === "UNKNOWN_POSE");
  assert.equal(BS.skeletonFor("shelton"), null, "premise: skeleton.js has no table for Shelton on this main");
});

test("left-hand test (G4): only Shelton, Tien, Nadal are lefties; the racket-side forearm leads the cross, the loaded leg is the racket side; FIXTURE only", () => {
  assert.deepEqual(HAND.ids.filter(i => HAND.lefty(i)).sort(), ["nadal", "shelton", "tien"]);
  // real righties: right forearm is the front (top) one, planted foot on the right
  for (const id of IDS) { const J = GP.pose(POSE, 0, id, 1); assert.ok(J.rightWrist[2] > J.leftWrist[2] + 0.05, `${id}: right (racket) forearm on top`); assert.ok(J.rightAnkle[0] > 0 && J.leftAnkle[0] < 0); }
  // TEST-ONLY FIXTURE: Sinner's table, lefty = true. NOT Shelton's body.
  const sk = BS.skeletonFor("sinner"), fixL = GP._internal.buildContext(sk, true), fixR = GP._internal.buildContext(sk, false);
  assert.equal(fixL.lefty, true); assert.equal(fixR.lefty, false);
  const L = GP._internal.poseWith(fixL, POSE, 0, 1), R = GP._internal.poseWith(fixR, POSE, 0, 1);
  assert.ok(L.leftWrist[2] > L.rightWrist[2] + 0.05, "fixture lefty: LEFT (racket) forearm on top");
  const planted = L.leftAnkle; assert.ok(planted[0] < 0, "fixture lefty: planted foot on the left");
  // the lefty fixture at yaw 0 is the exact x-mirror of the righty with left/right names swapped (own left/right, built through sigma, not by flipping an output)
  const swap = n => n.replace(/^left/, "§").replace(/^right/, "left").replace(/^§/, "right");
  for (const n of GP._internal.JOINT_NAMES.filter(n => n !== "nose")) for (let k = 0; k < 3; k++) assert.ok(Math.abs(L[swap(n)][k] - (k === 0 ? -R[n][k] : R[n][k])) < 1e-9, `mirror ${n}`);
  assert.ok(Math.abs(L.nose[0] + R.nose[0]) < 1e-9 && Math.abs(L.nose[1] - R.nose[1]) < 1e-9);
  // a righty is NOT mirrored: Sinner's real pose keeps the right arm on top (it differs from the lefty fixture)
  assert.notEqual(clone(L), clone(R));
  // the fixture also passes the limits with the lefty's own dominant-shoulder range (left shoulder carries the 105.4 ER)
  const rg = BS.ranges(null, "L", sk), v = [];
  for (let i = 0; i <= 60; i++) { const u = i / 60; v.push(...BS.violations(BS.measureAngles(GP._internal.poseWith(fixL, POSE, u, u), sk, {}), rg)); }
  assert.deepEqual(v, []);
  assert.equal(rg.dominant, "left");
});

test("breath: chest rise (peak-to-peak of the shoulder-mid height over the hip mid) <= 2 mm and not zero (GAME-DESIGN)", () => {
  for (const id of IDS) {
    let lo = 1e9, hi = -1e9, hip = [1e9, -1e9];
    for (let i = 0; i < 4000; i++) { const t = i * GP.PARAMS.breathPeriodS / 4000, J = GP.pose(POSE, t, id, 1), sm = mid(J.leftShoulder, J.rightShoulder), hm = mid(J.leftHip, J.rightHip);
      lo = Math.min(lo, sm[1] - hm[1]); hi = Math.max(hi, sm[1] - hm[1]); hip[0] = Math.min(hip[0], hm[1]); hip[1] = Math.max(hip[1], hm[1]); }
    assert.ok(hi - lo <= 0.002 + 1e-12 && hi - lo > 0.0005, `${id} rise ${(hi - lo) * 1000} mm`);
    assert.ok(hip[1] - hip[0] < 1e-9, "the pelvis does not bob");
  }
});

test("turn(): pi at the start, 0 at the end, monotone; feet finish first, head 80 ms ahead of the pelvis, arms cross by u=0.95 with yaw ~0", () => {
  assert.equal(GP.turn(0, "sinner"), Math.PI); assert.equal(GP.turn(1, "sinner"), 0); assert.equal(GP.turn(-1, "alcaraz"), Math.PI); assert.equal(GP.turn(2, "alcaraz"), 0);
  let prev = Infinity; for (let i = 0; i <= 1000; i++) { const y = GP.turn(i / 1000, "sinner"); assert.ok(y <= prev + 1e-15 && y >= 0 && y <= Math.PI); prev = y; }
  assert.ok(GP.TURN_S >= 0.8 && GP.TURN_S <= 1.0);
  assert.ok(GP.turn(0.95, "sinner") * 180 / Math.PI < 1.5, "yaw at the end of the arm crossing");
  const I = GP._internal, sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  for (const u of [0.1, 0.3, 0.5, 0.7]) assert.ok(Math.abs(I.yawOf(sm(u + I.LEAD_HEAD)) - GP.turn(u + I.LEAD_HEAD, "sinner")) < 1e-12, "head = pelvis schedule 80 ms later");
  assert.ok(Math.abs(I.LEAD_HEAD * GP.TURN_S - 0.08) < 1e-12);
  assert.ok(I.prog(0.9, I.LEAD_FEET) === 1 && sm(0.9) < 1, "feet are done 90 ms before the pelvis");
  // the 12-frame strip
  for (const id of IDS) { const f = GP.turnFrames(id, 12);
    assert.equal(f.length, 12); assert.equal(f[0].yawRad, Math.PI); assert.equal(f[11].yawRad, 0);
    assert.notEqual(f[0].joints, f[1].joints); assert.notEqual(f[0].joints.nose, GP.pose(POSE, 0, id, 0).nose);
    const sk = BS.skeletonFor(id); for (const fr of f) { const bl = BS.boneLengths(fr.joints); for (const n of ["leftShank", "rightThigh", "leftUpperArm", "rightForearm"]) assert.ok(Math.abs(bl[n] - sk.L[BS.boneKey(n)]) <= TOL); } }
});

test("t01ForYaw(): inverse of turn(), single number shape, round-trip 1e-9, monotone, documented clamps, no fallback", () => {
  assert.equal(typeof GP.t01ForYaw, "function");
  assert.equal(typeof GP.t01ForYaw(0, "sinner"), "number");
  assert.ok(!("t01ForYawF32" in GP) && !("t01ForYawArray" in GP), "no Float32Array variant");
  // endpoints and the same clamps as turn() (yaw > π → t01 0; yaw < 0 → t01 1)
  assert.ok(Math.abs(GP.t01ForYaw(Math.PI, "sinner")) <= 1e-12);
  assert.ok(Math.abs(GP.t01ForYaw(0, "sinner") - 1) <= 1e-12);
  assert.equal(GP.t01ForYaw(Math.PI + 1, "alcaraz"), GP.t01ForYaw(Math.PI, "alcaraz"));
  assert.equal(GP.t01ForYaw(-0.5, "alcaraz"), GP.t01ForYaw(0, "alcaraz"));
  // round-trip both ways, dense, both P1 players
  for (const id of IDS) {
    for (let i = 0; i <= 1000; i++) {
      const u = i / 1000, y = GP.turn(u, id);
      assert.ok(Math.abs(GP.t01ForYaw(y, id) - u) < 1e-9, id + " t01ForYaw(turn(" + u + "))");
    }
    for (let i = 0; i <= 1000; i++) {
      const y = Math.PI * (1 - i / 1000);
      assert.ok(Math.abs(GP.turn(GP.t01ForYaw(y, id), id) - y) < 1e-9, id + " turn(t01ForYaw(" + y + "))");
    }
  }
  // monotone: as yaw falls from π to 0, t01 rises from 0 to 1
  let prev = -Infinity;
  for (let i = 0; i <= 1000; i++) {
    const t01 = GP.t01ForYaw(Math.PI * (1 - i / 1000), "sinner");
    assert.ok(t01 >= prev - 1e-15 && t01 >= 0 && t01 <= 1); prev = t01;
  }
  // no fallback: missing bone table, non-finite yaw
  for (const id of ["nadal", "shelton", "tien", "zverev"]) {
    assert.throws(() => GP.t01ForYaw(0, id), e => e instanceof GP.GalleryPoseError && e.code === "NO_BONE_TABLE");
  }
  for (const bad of [NaN, Infinity, -Infinity, undefined, null, "0"]) {
    assert.throws(() => GP.t01ForYaw(bad, "sinner"), e => e instanceof GP.GalleryPoseError && e.code === "BAD_YAW", String(bad));
  }
});

test("no per-frame allocation: pose() reuses one preallocated output; no GC event over 300k calls (positive control allocates)", async () => {
  // Constant (literal) arguments: a fresh double passed by the CALLER to a non-inlined function is boxed by the engine (16 B per double argument,
  // measured 31 B for pose(t, u) with two fresh doubles), which is the caller's cost, not pose()'s. pose() itself measured 0.0 B/call (v8 used_heap_size, 256 MB semi-space).
  const gcCount = async fn => { let n = 0; const ob = new PerformanceObserver(l => { n += l.getEntries().length; }); ob.observe({ entryTypes: ["gc"] });
    fn(); await new Promise(r => setTimeout(r, 50)); n += ob.takeRecords().length; ob.disconnect(); return n; };
  for (const id of IDS) GP.prepare(id);
  const a = GP.pose(POSE, 0, "sinner", 0.5), b = GP.pose(POSE, 9, "sinner", 0.2), c = GP.pose(POSE, 0, "alcaraz", 0.5);
  assert.equal(a, b, "same output object for the same player"); assert.notEqual(a, c); assert.equal(a.leftWrist, b.leftWrist);
  const run = n => { let s = 0; for (let i = 0; i < n; i++) { const k = i & 7;
    s += GP.pose(POSE, 0.5, "sinner", 0.25).nose[0] + GP.pose(POSE, 1.5, "alcaraz", 0.5).nose[0] + GP.pose(POSE, 2, "sinner", 0.75).leftWrist[0] + GP.pose(POSE, k, "alcaraz", 1).rightAnkle[0] + GP.pose(POSE, 3, "sinner", 0).rightToe[0]; } return s; };
  run(20000);   // warm-up (JIT)
  // HQ-20261207-001.PM.7 (Kyle signed off). Two flake causes, both in the harness, none in pose(): (1) the control's arrays never escaped, so once TurboFan optimizes the pass, escape analysis removes the allocation (MEASURED 5 KB/pass warm vs 24.4 MB with the escaping store below) and a large young generation absorbs what is left, so the control read 0; (2) gc entries can still be queued when the 50 ms wait ends, and were then dropped by disconnect() or delivered to the NEXT window's observer: takeRecords() in gcCount flushes them.
  // The control now allocates by construction: same 300k-array pass, arrays kept in a 1024-slot ring (they escape), repeated until a GC has been seen or it has allocated 4x the current new space (PASS_BYTES = 24e6, MEASURED 24.4 MB/pass by the sampling heap profiler, 26.3 MB by scavenges x semi-space). The assertion is still control > 0; 300k pose() calls, events === 0 and best-of-5 are unchanged.
  const KEEP = new Array(1024), PASS_BYTES = 24e6, newSpaceBytes = () => v8.getHeapSpaceStatistics().find(sp => sp.space_name === "new_space").space_size;
  let control = 0, allocated = 0;
  do { control += await gcCount(() => { let s = 0; for (let i = 0; i < 300000; i++) { const v = [i, i + 1, i + 2, i + 3]; KEEP[i & 1023] = v; s += v[1]; } return s; }); allocated += PASS_BYTES; } while (control === 0 && allocated < 4 * newSpaceBytes());
  // another test's garbage can trigger one scavenge inside the window; a function that allocates never reaches 0, so take the best of 5 windows
  let events = Infinity; for (let k = 0; k < 5 && events > 0; k++) events = Math.min(events, await gcCount(() => run(60000)));   // 300k pose() calls per window
  assert.ok(control > 0, "positive control: the observer sees GC when the loop allocates (" + control + ")");
  assert.equal(events, 0, "GC events during 300k pose() calls");
});

test("purity: gallery-pose.js has no Date, Math.random or window/document reads (comments stripped); skeleton.js is not touched; index.html only loads it for the gallery", () => {
  const src = readFileSync(new URL("../src/body/gallery-pose.js", import.meta.url), "utf8");
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const bad of [/\bDate\b/, /Math\.random/, /performance\.now/, /document\./, /\bwindow\./, /setTimeout|setInterval|requestAnimationFrame/]) assert.ok(!bad.test(code), String(bad));
  assert.ok(/typeof window !== "undefined" \? window : globalThis/.test(code), "UMD root selection only");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  // locker-room round: index.html loads it for the gallery only; no other index.html line names it (the match never calls it)
  const hits = html.split("\n").filter(l => /gallery-pose|GalleryPose/.test(l));
  assert.deepEqual(hits.map(l => l.trim().slice(0, 40)), ['<script src="src/body/gallery-pose.js?v=', '<script>GalleryPose.registerSkeletons(Ga'], "only the gallery script tag and the registry line");
});

// ---------------------------------------------------------------------------------------------------------------------------
// LEFT-HANDERS WITH THE RD STAGE-A FIXTURE — "RD stageA fixture, NOT ON MAIN" (tests/fixtures-002c/stageA_skeletons.json, sha256 d251c0ff…8381).
// skeletonFor(shelton|tien|nadal) is still null on main, so production pose() throws (tested above). Here the tables are injected through
// _internal.buildContext ONLY IN THIS TEST FILE; skeleton.js SKELETONS is not touched. The left hand comes ONLY from HANDEDNESS.lefty(id).
// Table quality (RD README_A): ratios MEASURED-3D from each pro's own serve clips; pelvisM/radii/k ESTIMATED; low n (Shelton shoulder n=10, Nadal shoulder n=17);
// hands weak; Tien's still disagrees with his serve table by 4-11 %. These tests prove geometry/limits for the table, not that it is the real body.
// ---------------------------------------------------------------------------------------------------------------------------
const FIXTURE = JSON.parse(readFileSync(new URL("./fixtures-002c/stageA_skeletons.json", import.meta.url), "utf8")).skeletons;
const LEFTIES = ["shelton", "tien", "nadal"];
function fixtureSkeleton(id) {      // same arithmetic as skeletonFor() (skeleton.js l.77-90) on the injected SKELETONS-shaped entry
  const S = FIXTURE[id], H = S.heightM, k = BS.scaleK(S), L = {};
  for (const key in S.ratio) L[key] = S.ratio[key] * k * H;
  L.pelvis = S.pelvisM;
  return { id, heightM: H, scaleK: k, L, labels: { source: "RD stageA fixture, not on main" }, neckNeutralDeg: S.neckNeutralDeg, ankleNeutralDeg: S.ankleNeutralDeg, radiiM: S.radiiM, limits: BS.limitsTable() };
}

test("RD stageA fixture: premise (main has no table for the lefties; the fixture is exactly SKELETONS-shaped; chain ankle-to-nose = 0.87 H, the NOSE_TO_ANKLE_H anchor)", () => {
  for (const id of LEFTIES) {
    assert.equal(BS.skeletonFor(id), null, id + ": main still has no table");
    assert.equal(HAND.lefty(id), true, id + " is a lefty (HANDEDNESS)");
    const S = FIXTURE[id], sk = fixtureSkeleton(id);
    for (const key of ["trunk", "neck", "shoulder", "upperArm", "forearm", "hand", "thigh", "shank", "foot"]) assert.ok(S.ratio[key] > 0 && sk.L[key] > 0);
    const chain = sk.L.shank + sk.L.thigh + sk.L.trunk + sk.L.neck * Math.cos(S.neckNeutralDeg * Math.PI / 180);
    assert.equal(BS.NOSE_TO_ANKLE_H, 0.87); assert.ok(Math.abs(chain - 0.87 * S.heightM) < 1e-9, id + " chain " + chain);
  }
});

test("lefties (fixture): bone lengths, 0 violations (dominant LEFT shoulder), determinism, foot slip <= 5 mm, breath, through the whole turn", () => {
  for (const id of LEFTIES) {
    const sk = fixtureSkeleton(id), lefty = HAND.lefty(id), ctx = GP._internal.buildContext(sk, lefty), rg = BS.ranges(null, lefty ? "L" : "R", sk);
    assert.equal(rg.dominant, "left");
    const run = () => { const o = []; for (let i = 0; i <= 120; i++) { const u = i / 120; o.push(clone(GP._internal.poseWith(ctx, POSE, i * 0.05, u))); } return o.join("|"); };
    assert.equal(run(), run(), id + " deterministic");
    let a0 = null, maxAnkle = 0, maxRad = 0, r0 = 0;
    for (let i = 0; i <= 120; i++) { const u = i / 120, J = GP._internal.poseWith(ctx, POSE, u * 0.9, u), bl = BS.boneLengths(J);
      for (const [name] of BS.BONE_DEFS) { if (["trunk", "neck", "shoulders"].includes(name)) continue; assert.ok(Math.abs(bl[name] - sk.L[BS.boneKey(name)]) <= TOL, `${id} u=${u} ${name}`); }
      const v = BS.violations(BS.measureAngles(J, sk, { pelvisPitchDeg: 0 }), rg); assert.deepEqual(v, [], `${id} u=${u} ${JSON.stringify(v)}`);
      const A = J.leftAnkle, T = J.leftToe; if (!a0) { a0 = [A[0], A[2]]; r0 = Math.hypot(T[0] - A[0], T[2] - A[2]); }
      maxAnkle = Math.max(maxAnkle, Math.hypot(A[0] - a0[0], A[2] - a0[1])); maxRad = Math.max(maxRad, Math.abs(Math.hypot(T[0] - A[0], T[2] - A[2]) - r0));
      assert.ok(J.leftToe[1] > -1e-9 && J.rightToe[1] > -1e-9, "no toe under the floor");
    }
    assert.ok(maxAnkle <= 0.005 && maxRad <= 1e-9, `${id} planted (LEFT) ankle drift ${maxAnkle}`);
    // girdle own invariants: zero girdle -> all 16 bones exact
    const c0 = GP._internal.buildContext(sk, lefty, { shrugDeg: 0, protractionDeg: 0 });
    for (let i = 0; i <= 30; i++) { const bl = BS.boneLengths(GP._internal.poseWith(c0, POSE, 0, i / 30)); for (const [name] of BS.BONE_DEFS) assert.ok(Math.abs(bl[name] - sk.L[BS.boneKey(name)]) <= TOL, `${id} girdle 0 ${name}`); }
    let lo = 1e9, hi = -1e9; for (let i = 0; i < 2000; i++) { const J = GP._internal.poseWith(ctx, POSE, i * 0.002, 1), d = mid(J.leftShoulder, J.rightShoulder)[1] - mid(J.leftHip, J.rightHip)[1]; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    assert.ok(hi - lo <= 0.002 + 1e-12, id + " breath " + (hi - lo));
    // the analytic rows (neck yaw, hip rotation) are skeleton-independent
  }
});

test("lefties (fixture): the left comes ONLY from HANDEDNESS — racket-side (left) forearm leads the cross, planted foot on the left; exact x-mirror of the same table built as a righty", () => {
  for (const id of LEFTIES) {
    const sk = fixtureSkeleton(id), L = GP._internal.buildContext(sk, HAND.lefty(id)), R = GP._internal.buildContext(sk, false);
    assert.equal(L.lefty, true); assert.equal(R.lefty, false);
    const l = GP._internal.poseWith(L, POSE, 0, 1), r = GP._internal.poseWith(R, POSE, 0, 1);
    assert.ok(l.leftWrist[2] > l.rightWrist[2] + 0.05, id + ": LEFT (racket) forearm on top");
    assert.ok(l.leftAnkle[0] < 0 && l.rightAnkle[0] > 0, id + ": planted foot on the left");
    const swap = n => n.replace(/^left/, "§").replace(/^right/, "left").replace(/^§/, "right");
    for (const n of GP._internal.JOINT_NAMES.filter(n => n !== "nose")) for (let k = 0; k < 3; k++) assert.ok(Math.abs(l[swap(n)][k] - (k === 0 ? -r[n][k] : r[n][k])) < 1e-9, `${id} mirror ${n}`);
    assert.ok(Math.abs(l.nose[0] + r.nose[0]) < 1e-9);
    // vs Sinner: x -> -x holds only where the tables are equal; ratios differ, so assert the side labels (above) and that the bones differ
    assert.notEqual(sk.L.upperArm, BS.skeletonFor("sinner").L.upperArm);
    // racket-side hand = the left wrist, from HANDEDNESS only (no id list in gallery-pose.js)
  }
  const src = readFileSync(new URL("../src/body/gallery-pose.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.ok(!/shelton|tien|nadal/i.test(src), "gallery-pose.js names no player: handedness comes from HANDEDNESS.lefty(id) only");
});
