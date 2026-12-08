// SECOND NEUTRAL POSE "arms_relaxed_hang" (stage 2, GAME-DESIGN) for all 22 pros. New file only; tests/gallery-pose.test.mjs and tests/gallery-skeletons.test.mjs are not touched.
// Same turn (TURN_S 0.9 s), same trunk/legs/feet/head as arms_crossed_shrug; arms hang relaxed (elbow about 16 deg, 0.99 x arm length), girdle at rest (shrug 0, protraction 0), no crossed wrist.
// Anchor-agnostic on purpose: every number below holds at the 0.87 anchor AND at the old 0.90 (the stage-1 commit can be dropped without touching this file); the crossed-pose pin has one digest per anchor.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { PerformanceObserver } from "node:perf_hooks"; import v8 from "node:v8";
const require = createRequire(import.meta.url);
const BS = require("../src/body/skeleton.js"), HAND = require("../src/players/handedness.js"), GP = require("../src/body/gallery-pose.js"), GS = require("../src/body/gallery-skeletons.js");
GP.registerSkeletons(GS.source, GS.entries);
const REL = "arms_relaxed_hang", CROSS = "arms_crossed_shrug", ALL = ["sinner", "alcaraz", ...GS.order], LEFTIES = ALL.filter(id => HAND.lefty(id));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const skOf = id => GP._internal.contextFor(id).sk, U601 = Array.from({ length: 601 }, (_, i) => i / 600);
// arms_crossed_shrug pinned bitwise: sha256 over 22 pros x 601 samples x 17 joints (scripts: stage2/scripts/crossed-digest.mjs), measured on the stage-1 code (0.87) and on 189cd2c (0.90)
// Re-pinned for HQ-20261207-001.PM.3 option B (segment table r4 aed9d570...: headNeck/upperArm/trunk/thigh/shank from the table, bones change by design).
// Was 84f1d5de...48c9f at 0.87 before the table (d59648c). The 0.9 pin predates the 0.87 anchor and is kept as history only.
const CROSSED_SHA = { "0.87": "33b380d3aa3dfbbe72d4ed9d1f70afd835fcd6d24c1e7b73daf1fa937e98a59f", "0.9": "9383061518e41e8e7f8db7239447ce3da1c35617f8244daee8684ea510b62178" };

test("POSES keys: exactly the default and the relaxed pose; TURN_S unchanged; an unknown id throws UNKNOWN_POSE with no default (pose, poseWith)", () => {
  assert.deepEqual(Object.keys(GP.POSES), [CROSS, REL]); assert.equal(GP.TURN_S, 0.9); assert.ok(Object.isFrozen(GP.POSES));
  for (const bad of ["nope", "", undefined, null, "ARMS_RELAXED_HANG", "arms_relaxed"]) {
    assert.throws(() => GP.pose(bad, 0, "sinner", 1), e => e.code === "UNKNOWN_POSE" && /arms_crossed_shrug, arms_relaxed_hang/.test(e.message), "pose " + bad);
    assert.throws(() => GP._internal.poseWith(GP._internal.contextFor("sinner"), bad, 0, 1), e => e.code === "UNKNOWN_POSE");
  }
  assert.throws(() => GP.turnFrames("sinner", 12, 0, "nope"), e => e.code === "UNKNOWN_POSE");
  assert.equal(GP.turnFrames("sinner", 12, 0, REL).length, 12); assert.equal(GP.turnFrames("sinner", 12).length, 12, "turnFrames still defaults to the crossed pose");
});

test("arms_crossed_shrug is bitwise unchanged (22 pros x 601 samples x 17 joints)", () => {
  const h = createHash("sha256"); for (const id of ALL) for (const u of U601) { const J = GP.pose(CROSS, u * GP.TURN_S, id, u); for (const n of GP._internal.JOINT_NAMES) h.update(JSON.stringify(J[n])); }
  const want = CROSSED_SHA[String(BS.NOSE_TO_ANKLE_H)]; assert.ok(want, "no pin for anchor " + BS.NOSE_TO_ANKLE_H); assert.equal(h.digest("hex"), want);
});

test("relaxed pose, 22 pros x 601 samples: 0 joint-limit violations (skeleton's violations vs joints.json, the dominant side per HANDEDNESS) and every non-constant angle stays 10 deg inside its bounds (Fils included)", () => {
  let worst = Infinity, worstAt = "";
  for (const id of ALL) {
    const sk = skOf(id), rg = BS.ranges(null, HAND.lefty(id) ? "L" : "R", sk), lo = {}, hi = {};
    for (const u of U601) { const A = BS.measureAngles(GP.pose(REL, u * GP.TURN_S, id, u), sk, { pelvisPitchDeg: 0 }), v = BS.violations(A, rg);
      assert.equal(v.length, 0, `${id} u=${u}: ${JSON.stringify(v)}`);
      for (const n in A) for (const ax in A[n]) { const x = A[n][ax]; if (x == null) continue; const k = n + "." + ax; lo[k] = Math.min(lo[k] ?? Infinity, x); hi[k] = Math.max(hi[k] ?? -Infinity, x); } }
    for (const k in lo) { const n = k.split(".")[0], r = (rg[/Shoulder$/.test(n) ? n : n.replace(/^(left|right)/, "").replace(/^./, c => c.toLowerCase())] || {})[k.split(".")[1]]; if (!r) continue;
      if (hi[k] < 1e-9 && r[0] === 0) continue;   // an angle that is 0 all the time on a [0, x] row has no DOF
      const m = Math.min(r[0] === 0 ? Infinity : lo[k] - r[0], r[1] - hi[k]);   // a [0, x] row is a magnitude row: 0 is its floor, only the upper bound is a margin
      if (m < worst) { worst = m; worstAt = id + " " + k; } }
  }
  assert.ok(worst >= 10, `tightest margin ${worst.toFixed(2)} deg at ${worstAt}`);
});

test("relaxed pose: the arms hang (elbow flexion 10..25 deg, wrists below the shoulders), no wrist crosses (wrists stay a shoulder width apart), through the whole turn", () => {
  for (const id of ALL) { const sk = skOf(id), L = sk.L;
    for (const u of U601) { const J = GP.pose(REL, u * GP.TURN_S, id, u), A = BS.measureAngles(J, sk, { pelvisPitchDeg: 0 });
      for (const s of ["left", "right"]) { assert.ok(A[s + "Elbow"].flexion > 10 && A[s + "Elbow"].flexion < 25, `${id} ${s} elbow ${A[s + "Elbow"].flexion}`); assert.ok(J[s + "Wrist"][1] < J[s + "Shoulder"][1] - 0.8 * (L.upperArm + L.forearm) * 0.9, `${id} ${s} wrist not hanging`); }
      assert.ok(len(sub(J.leftWrist, J.rightWrist)) >= 0.95 * L.shoulder, `${id} u=${u} wrists ${len(sub(J.leftWrist, J.rightWrist))} vs shoulder ${L.shoulder}`); } }
});

test("relaxed pose: the 16 table bones keep their length (limbs, hands, feet, pelvis exact to 1e-9; trunk/neck/shoulders within the 1.8 mm breath only, the girdle is at rest) and the feet are planted", () => {
  for (const id of ALL) { const L = skOf(id).L, side = HAND.lefty(id) ? "left" : "right"; let a0 = null, maxDrift = 0, maxBone = 0, maxSoft = 0, lowest = 0;
    for (const u of U601) { const J = GP.pose(REL, u * GP.TURN_S, id, u), d = (a, b) => len(sub(J[a], J[b])), sm = mid(J.leftShoulder, J.rightShoulder), hm = mid(J.leftHip, J.rightHip);
      for (const s of ["left", "right"]) for (const [bone, a, b] of [["upperArm", "Shoulder", "Elbow"], ["forearm", "Elbow", "Wrist"], ["hand", "Wrist", "Index"], ["thigh", "Hip", "Knee"], ["shank", "Knee", "Ankle"], ["foot", "Ankle", "Toe"]]) maxBone = Math.max(maxBone, Math.abs(d(s + a, s + b) - L[bone]));
      maxBone = Math.max(maxBone, Math.abs(d("leftHip", "rightHip") - L.pelvis));
      maxSoft = Math.max(maxSoft, Math.abs(d("leftShoulder", "rightShoulder") - L.shoulder), Math.abs(len(sub(sm, hm)) - L.trunk), Math.abs(len(sub(J.nose, sm)) - L.neck));
      const A = J[side + "Ankle"]; if (!a0) a0 = [A[0], A[2]]; maxDrift = Math.max(maxDrift, Math.hypot(A[0] - a0[0], A[2] - a0[1]));
      for (const n of ["leftAnkle", "rightAnkle", "leftToe", "rightToe"]) lowest = Math.min(lowest, J[n][1]); assert.ok(Math.abs(J[side + "Toe"][1]) < 1e-9, id + " planted toe on the ground"); }
    assert.ok(maxBone <= 1e-9, `${id} limb bone drift ${maxBone}`); assert.ok(maxSoft <= 2e-3, `${id} trunk/neck/shoulders ${maxSoft}`); assert.ok(maxDrift <= 5e-3, `${id} planted ankle drift ${maxDrift}`); assert.ok(lowest > -1e-9, `${id} lowest foot ${lowest}`); }
});

test("relaxed pose = the same turn: hips, knees, ankles, toes and nose are bitwise the crossed pose's (feet, pelvis yaw, head lead are shared), at 601 samples for all 22", () => {
  for (const id of ALL) for (const u of U601) { const a = JSON.stringify(["nose", "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle", "leftToe", "rightToe"].map(n => GP.pose(CROSS, u * GP.TURN_S, id, u)[n]));
    const b = JSON.stringify(["nose", "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle", "leftToe", "rightToe"].map(n => GP.pose(REL, u * GP.TURN_S, id, u)[n])); assert.equal(b, a, `${id} u=${u}`); }
});

test("determinism: two runs byte-identical, a fresh context equals the cached one, reduced motion (t01 omitted) == the end of the turn, one preallocated output per player", () => {
  const snap = id => U601.filter((_, i) => i % 5 === 0).map(u => JSON.stringify(GP.pose(REL, u * 0.9 + 0.31, id, u))).join("|");
  for (const id of ALL) { const a = snap(id), b = snap(id); assert.equal(a, b, id); }
  for (const id of ["sinner", "tien", "fils"]) { const c = GP._internal.buildContext(skOf(id), HAND.lefty(id)); for (const u of [0, 0.3, 1]) assert.equal(JSON.stringify(GP._internal.poseWith(c, REL, 1.2, u)), JSON.stringify(GP.pose(REL, 1.2, id, u)), id);
    assert.equal(JSON.stringify(GP.pose(REL, 2.5, id)), JSON.stringify(GP.pose(REL, 2.5, id, 1))); }
  assert.equal(GP.pose(REL, 0, "sinner", 0.5), GP.pose(REL, 9, "sinner", 0.2)); assert.equal(GP.pose(REL, 0, "sinner", 0.5), GP.pose(CROSS, 0, "sinner", 0.5), "the two poses share one output object per player (the caller copies what it keeps)");
});

test("left-handers (Shelton, Tien, Nadal) are built from HANDEDNESS.lefty only: the same table as a righty is the exact x-mirror (left/right swapped); gallery-pose.js names no player", () => {
  assert.deepEqual(LEFTIES.sort(), ["nadal", "shelton", "tien"]);
  for (const id of LEFTIES) { const sk = skOf(id), L = GP._internal.buildContext(sk, HAND.lefty(id)), R = GP._internal.buildContext(sk, false); assert.equal(L.lefty, true); assert.equal(R.lefty, false);
    const swap = n => n.replace(/^left/, "§").replace(/^right/, "left").replace(/^§/, "right");
    for (const u of [1]) { const l = GP._internal.poseWith(L, REL, 0.4, u), r = GP._internal.poseWith(R, REL, 0.4, u);   // the mirror is exact for the settled pose (the turn itself rotates the same way for both hands, as in tests/gallery-pose.test.mjs)
      for (const n of GP._internal.JOINT_NAMES) for (let k = 0; k < 3; k++) assert.ok(Math.abs(l[n === "nose" ? n : swap(n)][k] - (k === 0 ? -r[n][k] : r[n][k])) < 1e-9, `${id} u=${u} ${n}`); }
    assert.ok(GP.pose(REL, 0, id, 1).leftAnkle[0] < 0, id + ": loaded foot on the left (racket side)"); }
  const src = readFileSync(new URL("../src/body/gallery-pose.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.ok(!/shelton|tien|nadal/i.test(src));
});

test("no per-frame allocation in the relaxed pose either: no GC event over 300k pose() calls (positive control allocates)", async () => {
  const gcCount = async fn => { let n = 0; const ob = new PerformanceObserver(l => { n += l.getEntries().length; }); ob.observe({ entryTypes: ["gc"] }); fn(); await new Promise(r => setTimeout(r, 50)); n += ob.takeRecords().length; ob.disconnect(); return n; };
  for (const id of ALL) GP.prepare(id);
  const run = n => { let s = 0; for (let i = 0; i < n; i++) { const k = i & 7;
    s += GP.pose(REL, 0.5, "sinner", 0.25).nose[0] + GP.pose(REL, 1.5, "alcaraz", 0.5).leftWrist[0] + GP.pose(REL, 2, "fils", 0.75).rightWrist[0] + GP.pose(REL, k, "tien", 1).rightAnkle[0] + GP.pose(CROSS, 3, "sinner", 0).rightToe[0]; } return s; };
  run(20000);
  // HQ-20261207-001.PM.7 (Kyle signed off). Two flake causes, both in the harness, none in pose(): (1) the control's arrays never escaped, so once TurboFan optimizes the pass, escape analysis removes the allocation (MEASURED 5 KB/pass warm vs 24.4 MB with the escaping store below) and a large young generation absorbs what is left, so the control read 0; (2) gc entries can still be queued when the 50 ms wait ends, and were then dropped by disconnect() or delivered to the NEXT window's observer: takeRecords() in gcCount flushes them.
  // The control now allocates by construction: same 300k-array pass, arrays kept in a 1024-slot ring (they escape), repeated until a GC has been seen or it has allocated 4x the current new space (PASS_BYTES = 24e6, MEASURED 24.4 MB/pass by the sampling heap profiler, 26.3 MB by scavenges x semi-space). The assertion is still control > 0; 300k pose() calls, events === 0 and best-of-5 are unchanged.
  const KEEP = new Array(1024), PASS_BYTES = 24e6, newSpaceBytes = () => v8.getHeapSpaceStatistics().find(sp => sp.space_name === "new_space").space_size;
  let control = 0, allocated = 0;
  do { control += await gcCount(() => { let s = 0; for (let i = 0; i < 300000; i++) { const v = [i, i + 1, i + 2, i + 3]; KEEP[i & 1023] = v; s += v[1]; } return s; }); allocated += PASS_BYTES; } while (control === 0 && allocated < 4 * newSpaceBytes());
  let events = Infinity; for (let k = 0; k < 5 && events > 0; k++) events = Math.min(events, await gcCount(() => run(60000)));
  assert.ok(control > 0, "positive control (" + control + ")"); assert.equal(events, 0, "GC events during 300k pose() calls");
});

test("the match is untouched by stage 2: skeleton.js and index.html do not mention the new pose", () => {
  for (const f of ["src/body/skeleton.js", "index.html"]) assert.ok(!/arms_relaxed_hang/.test(readFileSync(new URL("../" + f, import.meta.url), "utf8")), f);
});
