// HQ-20261117-002.PM.1 — fixed-length skeleton, SOURCED joint limits, per-segment draw order. Run: node --test src/body/test/skeleton.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { measurementClips } from "../tools/load-motions.mjs";
import { solveAll, lengthAndLimits, ryanCase, depthSignAudit, RYAN_FRAMES } from "../tools/evidence.mjs";
const require = createRequire(import.meta.url);
const SK = require("../skeleton.js"), BJ = require("../joints.js");
const JSON_TABLE = JSON.parse(readFileSync(new URL("../../../datasets/anatomy/joints.json", import.meta.url), "utf8"));
const TOL_M = 1e-6;            // bone length tolerance (metres)
const runs = solveAll();

test("limits are READ from datasets/anatomy/joints.json, sourceIds kept, no numbers in joints.js", () => {
  const T = BJ.table;
  for (const [jn, J] of Object.entries(JSON_TABLE.joints)) for (const [ax, r] of Object.entries(J.axes)) {
    const row = T.rows[jn + "." + ax];
    assert.ok(row, jn + "." + ax);
    assert.equal(row.sourceId, r.sourceId, "sourceId kept " + jn + "." + ax);
    assert.equal(row.label, r.label, "label kept " + jn + "." + ax);
    if (r.minDeg == null || r.maxDeg == null) assert.equal(row.enforced, false, "null row has no clamp " + jn + "." + ax);
    else if (!row.widenedFrom) { assert.equal(row.minDeg, r.minDeg); assert.equal(row.maxDeg, r.maxDeg); }
  }
  const src = readFileSync(new URL("../joints.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.equal((src.match(/\b(1[0-9]{2}|[2-9][0-9])(\.\d+)?\b/g) || []).length, 0, "no limit numbers hard-coded in joints.js");
  assert.doesNotMatch(T.source, /pending/i);
});

test("CDC means are widened to the row's AAOS alternative (rule 3), recorded", () => {
  const w = BJ.table.widened.map(x => `${x.joint}.${x.axis}.${x.side}:${x.cdcMeanDeg}->${x.usedDeg}`).sort();
  assert.deepEqual(w, ["ankle.dorsiPlantarflexion.max:12.7->20", "elbow.flexionExtension.max:144.6->150", "hip.flexionExtension.min:-17.4->-20", "shoulder.flexionExtension.max:168.8->180"]);
});

test("dominant shoulder ER = 105.4 (garret_2024_meta), never the dynamic 172; non-dominant stays clinical 90", () => {
  assert.equal(BJ.table.dominantShoulderER.deg, 105.4);
  assert.equal(BJ.table.dominantShoulderER.sourceId, "garret_2024_meta");
  for (const hand of ["R", "L"]) {
    const rg = SK.ranges(null, hand, SK.skeletonFor("sinner")), dom = hand === "R" ? "rightShoulder" : "leftShoulder", non = hand === "R" ? "leftShoulder" : "rightShoulder";
    assert.equal(rg[dom].rotation[1], 105.4); assert.equal(rg[non].rotation[1], 90); assert.equal(rg[dom].rotation[0], -70);
    assert.ok(JSON.stringify(rg).indexOf("172") < 0);
  }
});

test("one skeleton per player: heightM SOURCED (game value), proportions MEASURED and reproducible", () => {
  const html = readFileSync(new URL("../../../index.html", import.meta.url), "utf8");
  for (const id of ["alcaraz", "sinner"]) {
    const sk = SK.skeletonFor(id), S = SK.SKELETONS[id];
    const hm = html.match(new RegExp(`id: "${id}",[^\\n]*heightM: ([0-9.]+)`));
    assert.equal(sk.heightM, +hm[1], id + " heightM equals the game's");
    const ms = measurementClips(id).map(c => c.m), r = SK.measureBoneRatios(ms);
    for (const k in S.ratio) assert.ok(Math.abs(r[k].ratio - S.ratio[k]) < 5e-4, `${id} ${k} ratio ${r[k].ratio} vs table ${S.ratio[k]}`);
    assert.ok(Math.abs(SK.measureNeckNeutral(ms) - S.neckNeutralDeg) < 0.05);
    assert.ok(Math.abs(SK.measureAnkleNeutral(ms) - S.ankleNeutralDeg) < 0.05);
    // HQ-20261207-001.PM.3 option B: the exact 0.87 lock is removed; the standing ankle→nose chain is the segment table's
    // 0.8696 H = 3 SOURCED segments + 1 ESTIMATED (headNeck). NOSE_TO_ANKLE_H stays 0.87 (scale for the bones the table does not set).
    const L = sk.L, chain = L.shank + L.thigh + L.trunk + L.neck * Math.cos(S.neckNeutralDeg * Math.PI / 180);
    assert.equal(SK.NOSE_TO_ANKLE_H, 0.87);
    assert.ok(Math.abs(chain / sk.heightM - 0.8696) <= 0.001 && Math.abs(chain / sk.heightM - 0.8696) < 1e-9);
    assert.equal(sk.L.pelvis, S.pelvisM);
  }
});

test("EVERY frame of every serve: bone lengths constant (≤ 1e-6 m) and ZERO joint-limit violations", () => {
  const lines = [];
  for (const run of runs) {
    const r = lengthAndLimits(run);
    lines.push(`${run.id} | ${run.clip} | ${run.mode} | frames ${run.res.length} | max |ΔL| ${r.maxErr.toExponential(2)} m | violations ${r.viol.length}`);
    assert.ok(r.maxErr <= TOL_M, run.clip + " max bone error " + r.maxErr);
    assert.equal(r.viol.length, 0, run.clip + " violations " + JSON.stringify(r.viol.slice(0, 3)));
  }
  console.log(lines.join("\n"));
  assert.ok(runs.filter(r => r.id === "alcaraz" && r.live).length >= 2 && runs.filter(r => r.id === "sinner" && r.live).length >= 2);
});

test("hinge knee bends one way only: a forward-bent knee is turned back by the hip-rotation limit", () => {
  const sk = SK.skeletonFor("sinner"), H = sk.heightM;
  const base = { leftHip: [-0.09, 0.5 * H, 0], rightHip: [0.09, 0.5 * H, 0], leftShoulder: [-0.19, 0.83 * H, 0], rightShoulder: [0.19, 0.83 * H, 0], nose: [0, 0.93 * H, 0.08],
    leftElbow: [-0.22, 0.65 * H, 0], rightElbow: [0.22, 0.65 * H, 0], leftWrist: [-0.22, 0.5 * H, 0.05], rightWrist: [0.22, 0.5 * H, 0.05] };
  // right shank folds FORWARD (toward +z, the front): impossible for a knee
  const cap = { ...base, leftKnee: [-0.09, 0.26 * H, 0.02], leftAnkle: [-0.09, 0.03 * H, 0], rightKnee: [0.09, 0.26 * H, 0], rightAnkle: [0.09, 0.15 * H, 0.35] };
  const r = SK.solveFrame(cap, sk, { mode: "direction", hand: "R", noYawSearch: true });
  const a = SK.measureAngles(r.joints, sk, { pelvisPitchDeg: r.pelvisPitchDeg });
  assert.ok(r.clamps.some(c => c.joint === "rightHip" && c.axis === "rotation"), "hip rotation clamp recorded");
  assert.ok(a.rightHip.rotation >= -45 - 1e-6 && a.rightHip.rotation <= 45 + 1e-6);
  assert.ok(a.rightKnee.flexion <= 137.7 + 1e-6);
});

test("waist rotation: pelvis and thorax yaw separately; X-factor clamped to the SOURCED ±30 (thorax.axialRotation)", () => {
  const sk = SK.skeletonFor("alcaraz"), H = sk.heightM, rot = (p, deg) => { const a = deg * Math.PI / 180; return [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)]; };
  const cap = { leftHip: [-0.09, 0.5 * H, 0], rightHip: [0.09, 0.5 * H, 0], leftShoulder: rot([-0.2, 0.82 * H, 0], 50), rightShoulder: rot([0.2, 0.82 * H, 0], 50), nose: [0, 0.93 * H, 0.08],
    leftElbow: [-0.25, 0.65 * H, 0], rightElbow: [0.25, 0.65 * H, 0], leftWrist: [-0.25, 0.5 * H, 0.05], rightWrist: [0.25, 0.5 * H, 0.05],
    leftKnee: [-0.09, 0.27 * H, 0.03], rightKnee: [0.09, 0.27 * H, 0.03], leftAnkle: [-0.09, 0.04 * H, 0], rightAnkle: [0.09, 0.04 * H, 0] };
  const r = SK.solveFrame(cap, sk, { mode: "direction", hand: "R", noYawSearch: true });
  const a = SK.measureAngles(r.joints, sk, { pelvisPitchDeg: r.pelvisPitchDeg });
  assert.ok(Math.abs(Math.abs(a.trunk.rotation) - 30) < 1e-6, "clamped to 30: " + a.trunk.rotation);
  assert.ok(r.clamps.some(c => c.joint === "trunk" && c.axis === "rotation" && Math.abs(Math.abs(c.captured) - 50) < 1));
  const r2 = SK.solveFrame(cap, sk, { mode: "direction", hand: "R" });   // with the pelvis-yaw search the pelvis turns to share the 50°
  const a2 = SK.measureAngles(r2.joints, sk, { pelvisPitchDeg: r2.pelvisPitchDeg });
  assert.ok(Math.abs(a2.trunk.rotation) <= 30 + 1e-6 && r2.pelvisYawSolvedDeg !== 0, "pelvis yaw solved separately: " + r2.pelvisYawSolvedDeg);
});

test("cos rule: a foreshortened bone keeps its image-plane projection and gets depth ±sqrt(L² − L2D²)", () => {
  const sk = SK.skeletonFor("sinner"), H = sk.heightM, L = sk.L.shank;
  const cap = { leftHip: [-0.09, 0.5 * H, null], rightHip: [0.09, 0.5 * H, null], leftShoulder: [-0.19, 0.83 * H, null], rightShoulder: [0.19, 0.83 * H, null], nose: [0, 0.93 * H, null],
    leftElbow: [-0.22, 0.65 * H, null], rightElbow: [0.22, 0.65 * H, null], leftWrist: [-0.22, 0.5 * H, null], rightWrist: [0.22, 0.5 * H, null],
    leftKnee: [-0.09, 0.26 * H, null], leftAnkle: [-0.09, 0.26 * H - 0.6 * L, null], rightKnee: [0.09, 0.26 * H, null], rightAnkle: [0.09, 0.03 * H, null] };
  const r = SK.solveFrame(cap, sk, { mode: "image", hand: "R", noYawSearch: true });
  const K = r.joints.leftKnee, A = r.joints.leftAnkle, l2 = Math.hypot(A[0] - K[0], A[1] - K[1]);
  assert.ok(Math.abs(Math.hypot(A[0] - K[0], A[1] - K[1], A[2] - K[2]) - L) < 1e-9, "full 3D length");
  if (!r.clamps.some(c => /left(Knee|Hip)/.test(c.joint))) assert.ok(Math.abs(Math.abs(A[2] - K[2]) - Math.sqrt(L * L - l2 * l2)) < 1e-9);
  assert.ok(l2 < L, "drawn short on screen, solved at full length");
});

test("Ryan's case: Alcaraz back (right) leg folded at landing — shank drawn AFTER thigh from the back-leg slant and the game's behind cameras", () => {
  const all = ryanCase(runs), rows = all.filter(r => r.folded);
  assert.equal(all.length, RYAN_FRAMES[1] - RYAN_FRAMES[0] + 1, "every frame 325–342 reported");
  assert.ok(rows.length >= 3, "landing frames with solved knee flexion ≥ 120° exist: " + rows.length);
  const sk = SK.skeletonFor("alcaraz");
  let overlapped = 0;
  for (const r of rows) {
    assert.ok(r.kneeFlexSolvedDeg >= 120 && r.kneeFlexSolvedDeg <= 137.7 + 1e-6);
    assert.ok(Math.abs(r.thigh3D - sk.L.thigh) < 1e-6 && Math.abs(r.shank3D - sk.L.shank) < 1e-6, "full 3D lengths");
    for (const cn of ["slantRight", "serveCam", "broadcast"]) { const c = r.cams[cn];
      assert.ok(c.thighIdx >= 0 && c.shankIdx >= 0, "both segments drawn (none deleted)");
      if (c.overlap) { overlapped++; assert.ok(c.shankOverThigh, `frame ${r.frame} ${cn}: shank must be drawn after (over) the thigh`); } }
    for (const cn of ["topDown", "slantLeft"]) assert.ok(r.cams[cn].thighIdx >= 0 && r.cams[cn].shankIdx >= 0);
  }
  assert.ok(overlapped >= 3, "the fold overlaps on screen in several frames: " + overlapped);
  assert.ok(rows.some(r => Object.values(r.cams).some(c => c.shankProjM < 0.6 * sk.L.shank)));
});

/* HQ-20261207-001.PM.15 — FRAME 338 PENETRATION FLOOR (Kyle's C2 AMENDMENT, records Event 135, tightened by the PM ruling at 12:58 PM ET). PM.9's "338 = no overlap" is
   replaced by: over the 12-point sweep (bone x0.99/1.00/1.01 x radii x0.98/1.00/1.01/1.02) the top-down thigh/shank penetration at 338 is at most PEN_FLOOR_M.
   Penetration = radii sum - closest top-down distance between a thigh sample and a shank sample (10 samples per bone, samples within 1.6 x max(rT, rS) of the knee
   skipped: the sampling and overlap rule of segmentsInDrawOrder); > 0 = overlap (deepest sample pair), <= 0 = no overlap (minus the margin). Where the graze overlaps it is
   drawn THIGH over (depth gap about -49 mm, MEASURED) against the capture's calf-over: the amendment accepts that as a sub-pixel graze, and the floor is what accepts it. */
const PEN_FLOOR_M = 0.004;   // GAME-DESIGN: worst MEASURED 3.153 mm at bone×0.99/radii×1.02 corner; px size ESTIMATED until PM.17 measures it.
const F333_GUARD_M = 0.0074;   // GAME-DESIGN: minimum MEASURED f333 penetration over the same sweep, 7.968 mm, minus 0.5 mm, rounded DOWN to 0.1 mm (the flat 8 mm applies only if the minimum is >= 8.5 mm)
const POS_CONTROL_RADII = 1.07;   // GAME-DESIGN: radii x1.07 puts all 12 points over the floor (MEASURED min 5.528 mm, max 14.334 mm)
const PEN_SWEEP = [[0.99, 0.98], [0.99, 1], [0.99, 1.01], [0.99, 1.02], [1, 0.98], [1, 1], [1, 1.01], [1, 1.02], [1.01, 0.98], [1.01, 1], [1.01, 1.01], [1.01, 1.02]];   // [bone (thigh and shank), radii]
function topDownGraze(kb, kr, k) {
  const run = runs.find(r => r.id === "alcaraz" && /poetry/.test(r.clip) && r.mode === "direction"), sk0 = SK.skeletonFor("alcaraz");
  const cam = SK.orthoCamera([0, -1, 0], [0, 0, 1]), L = { ...sk0.L }; L.thigh *= kb; L.shank *= kb;
  const sk = Object.create(sk0, { L: { value: Object.freeze(L), enumerable: true } });
  const radii = { ...sk0.radiiM, thigh: sk0.radiiM.thigh * kr, shank: sk0.radiiM.shank * kr }, rT = radii.thigh, rS = radii.shank;
  const J = SK.solveMotion(run.m, sk, { mode: "direction" })[k].joints, K = J.rightKnee, lim = 1.6 * Math.max(rT, rS), N = 9;
  const P = (a, b) => Array.from({ length: N + 1 }, (_, i) => a.map((v, j) => v + (b[j] - v) * i / N));
  let closest = Infinity, over = 0;
  for (const a of P(J.rightHip, K)) { if (Math.hypot(...a.map((v, j) => v - K[j])) < lim) continue; const qa = cam.project(a);
    for (const b of P(K, J.rightAnkle)) { if (Math.hypot(...b.map((v, j) => v - K[j])) < lim) continue; const qb = cam.project(b);
      const d = Math.hypot(qa.x - qb.x, qa.y - qb.y) / ((qa.s + qb.s) / 2); closest = Math.min(closest, d); if (d < rT + rS) over++; } }
  const o = SK.segmentsInDrawOrder(J, cam, radii), names = o.order.map(x => x.name);
  const pair = o.pairs.find(p => [p.far, p.near].includes("rightThigh") && [p.far, p.near].includes("rightShank"));
  return { kb, kr, overlap: !!pair, pairs: over, penetrationM: (rT + rS) - closest,
    order: pair ? (names.indexOf("rightShank") > names.indexOf("rightThigh") ? "calf over" : "thigh over") : "no overlap", gapM: pair ? (pair.far === "rightThigh" ? 1 : -1) * pair.meanDepthGap : null };
}
const penSweep = (k, kr0 = 1) => PEN_SWEEP.map(([kb, kr]) => topDownGraze(kb, kr * kr0, k));
const penMm = m => (m * 1000).toFixed(3);
const penTable = rows => rows.map(r => `bone x${r.kb} radii x${r.kr}: ${r.order}, penetration ${penMm(r.penetrationM)} mm`).join("; ");

test("Ryan's case from ABOVE (r5 re-lock): on every folded frame where thigh and calf overlap top-down, the calf is drawn over the thigh unless the capture's own top-down depth puts the thigh on top (then the capture's order is kept, never forced) — no listed exception (338 retired, r5 / PM.9); Ryan's 330–334 match the capture frame by frame; per-frame result locked", () => {
  /* r4 (HQ-20261117-002.PM.1) re-lock, reason: pelvis-yaw continuity (YAW_RATE_DEG_S = 300°/s, GAME-DESIGN, same rule as
     the pitch). Before r4 the per-frame yaw search jumped δ −10 → −20 → −30 → −45 → −60° over 332–339 (up to 15° in 5.2 ms,
     ≈ 2900°/s), which is what made 333 calf-over (gap 0.004 m) against the capture. With the rate limit δ moves ≤ 1.56°/frame
     there, so 330–334 now follow the capture (thigh over, MEASURED: see r4/evidence/ryan-topdown.json) and 325/326 overlap.
     EXCEPTION, listed not hidden: frame 338 is drawn thigh over (gap 0.063 m) while the capture puts the calf over (gap
     0.023 m). The capture's landing turns the legs against the hip line faster than the pelvis may now follow; the right hip
     rotation is clamped (−104.2° → −45°, SOURCED limit) and the bone directions move with it. Reported in the r4 HANDIN for a decision.
     r5 re-lock (HQ-20261207-001.PM.9): exception 338 NO LONGER APPLIES, so it is retired, not widened. Two commits moved the drawn leg
     (git bisect, MEASURED): 4f7dfd8 (0.87 H anchor: every bone × 0.9667, the knee and ankle slide toward the hip along the same
     directions) made 337 overlap thigh-over (the capture agrees, 0.028 m: legal) and left 338 thigh over (0.062 m); f2beed9 (true-scale bones,
     Alcaraz shank 0.4255 → 0.4502 m, thigh unchanged 0.4484) moved the ankle out so that at 337 and 338 no thigh/shank sample pair is
     within the radii sum (0.098 + 0.0586 m) top-down any more (338: closest 0.1582 m, margin +0.0016 m). Where nothing overlaps no order is drawn,
     so there is nothing to force; the capture's calf-over at 338 (gap 0.023 m) is unchanged. Every listed exception is gone: any frame drawn
     thigh-over must now have the capture's own depth putting the thigh on top (per-frame values: PM.9 REPORT.md). */
  const rows = ryanCase(runs);
  for (const r of rows.filter(r => r.folded && r.cams.topDown.overlap)) {
    if (r.cams.topDown.shankOverThigh) continue;
    assert.ok(r.captureTopDown.overlap && !r.captureTopDown.shankOverThigh, `frame ${r.frame}: thigh drawn on top from above although the capture does not put it there`);
  }
  // Ryan's frames 330–334: same order as the capture on every frame (Kyle: 330–332 stay as the capture shows)
  const at = f => rows.find(r => r.frame === f);
  for (let f = 330; f <= 334; f++) assert.equal(at(f).cams.topDown.result, at(f).captureTopDown.result, "frame " + f + " matches the capture");
  // 338 (PM.15 r1): the capture still has the calf over (0.023 m, MEASURED); the drawn leg is a sub-pixel thigh-over graze, held by PEN_FLOOR_M (penetration <= 4 mm over the 12-point sweep)
  assert.equal(at(338).captureTopDown.result, "SHANK OVER THIGH", "338: the capture's own depth puts the calf over");
  // 338 (PM.15, replaces PM.9's "no overlap"): the drawn top-down penetration is at most PEN_FLOOR_M at every point of the 12-point sweep (a sub-pixel graze; where it overlaps it is drawn thigh over)
  { const rows = penSweep(338), bad = rows.filter(r => r.penetrationM > PEN_FLOOR_M);
    assert.equal(rows.length, 12, `338: the sweep has ${rows.length} points, expected 12`);
    for (const r of rows) assert.equal(r.overlap, r.pairs > 0, `bone x${r.kb} radii x${r.kr}: overlap flag of segmentsInDrawOrder agrees with the sample pairs`);
    assert.equal(bad.length, 0, `338: ${bad.length} of ${rows.length} sweep points exceed the floor ${penMm(PEN_FLOOR_M)} mm — ${penTable(rows)}`); }
  // regression lock of the r5 top-down result, frames 325–342 (r4 listed 338 as thigh over shank; PM.9/r5 said no overlap, superseded by PM.15: 338 is a sub-pixel thigh-over graze held by PEN_FLOOR_M; r2 value in brackets where it changed: 325/326/334 no overlap, 333 SHANK OVER THIGH)
  const expect = { 325: "thigh over shank", 326: "thigh over shank", 330: "thigh over shank", 331: "thigh over shank", 332: "thigh over shank", 333: "thigh over shank", 334: "thigh over shank" };
  for (const r of rows.filter(r => r.frame !== 338)) assert.equal(r.cams.topDown.result, expect[r.frame] || "no overlap", "frame " + r.frame);   // 338 is held by the penetration floor above, not by "no overlap"
});

test("338 penetration floor (PM.15): separation guard — Ryan's real f333 overlap stays well above the floor over the same 12-point sweep, so the floor cannot hide a real overlap; POSITIVE CONTROL: inflated radii x1.07 put all 12 of the 338 points over the floor", () => {
  const real = penSweep(333), min = Math.min(...real.map(r => r.penetrationM));
  assert.equal(real.length, 12, `f333: the sweep has ${real.length} points, expected 12`);
  for (const r of real) assert.ok(r.overlap && r.pairs >= 1, `f333 bone x${r.kb} radii x${r.kr}: a real overlap`);
  assert.ok(min >= F333_GUARD_M, `f333 minimum penetration ${penMm(min)} mm is below the guard ${penMm(F333_GUARD_M)} mm — ${penTable(real)}`);
  assert.ok(F333_GUARD_M > 1.8 * PEN_FLOOR_M, "the guard sits clearly above the floor (7.4 mm vs 4 mm)");
  // POSITIVE CONTROL (PM.15 r1, amended by Kyle): a SINGLE control, radii x1.07, must be red at 12 of 12 points (MEASURED min 5.528 mm)
  const ctl = penSweep(338, POS_CONTROL_RADII), red = ctl.filter(r => r.penetrationM > PEN_FLOOR_M);
  assert.equal(ctl.length, 12, `control: the sweep has ${ctl.length} points, expected 12`);
  assert.equal(red.length, 12, `positive control: radii x${POS_CONTROL_RADII} must put 12 of 12 points over the floor (${red.length}); min ${penMm(Math.min(...ctl.map(r => r.penetrationM)))} mm`);
  const shrunk = penSweep(333, 0.95).filter(r => !(r.penetrationM >= F333_GUARD_M));
  assert.ok(shrunk.length >= 1, "guard control (PARTIAL: 3 of 12 points; the strong control is the 9 mm guard mutant): radii x0.95 on f333 must fall under the guard at some point (" + shrunk.length + " of 12)");
});

test("Root cause guard (r2): an airborne back leg keeps the capture's side of the hip — the knee is never swung in front of the hip by IK to an ankle the fixed bones cannot reach", () => {
  for (const r of ryanCase(runs).filter(r => r.folded && Math.abs(r.thighBackCapturedDeg) >= 5)) {
    assert.equal(Math.sign(r.thighBackSolvedDeg), Math.sign(r.thighBackCapturedDeg), `frame ${r.frame}: captured thigh ${r.thighBackCapturedDeg}° behind vertical, solved ${r.thighBackSolvedDeg}°`);
    assert.equal(r.airW, 1, "foot in the air → bone directions from the capture");
  }
});

test("depth-sign audit 325–342: every cos-rule pick against the capture's depth hint carries a reason; the solve itself never goes against the captured depth", () => {
  let audited = 0;
  for (const mode of ["direction", "image"]) for (const row of depthSignAudit(runs, mode)) for (const b of Object.values(row.bones)) {
    if (b.cosRuleAgainstHint) assert.match(b.why, /clamps .* vs .* chosen sign/);
    assert.equal(b.usedAgainstHint, false, `frame ${row.frame} ${mode}: the used direction keeps the captured depth sign`);
    if (b.cosRule) audited++;
  }
  assert.equal(audited, 2 * 2 * (RYAN_FRAMES[1] - RYAN_FRAMES[0] + 1), "both bones, both modes, every frame audited");
});

test("pelvis pitch (r2 fix 1): solved as part of the root rotation, NOT clamped (null row), smooth, and it frees a back leg past hip extension when the trunk leans", () => {
  assert.equal(BJ.table.rows["pelvis.tiltObliquity"].enforced, false, "pelvis.tiltObliquity null row: no clamp");
  for (const run of runs.filter(r => r.live)) {
    for (let k = 1; k < run.res.length; k++) { const a = run.res[k - 1], b = run.res[k], dt = Math.abs(b.t - a.t);
      assert.ok(Math.abs(b.pelvisPitchDeg - a.pelvisPitchDeg) <= Math.max(0.5, SK.PITCH_RATE_DEG_S * dt) + 1e-9, `${run.clip} ${run.mode} frame ${k}: pitch step ${b.pelvisPitchDeg - a.pelvisPitchDeg}`); }
    assert.ok(run.res.every(r => r.pelvisPitchDeg >= SK.PELVIS_PITCH_MIN && r.pelvisPitchDeg <= SK.PELVIS_PITCH_MAX));
    assert.ok(run.res.every(r => !r.clamps.some(c => c.joint === "pelvis")), "no pelvis clamp");
  }
  // synthetic: trunk leans 30° forward, right thigh 40° behind vertical (knee 90°), left leg planted
  const sk = SK.skeletonFor("alcaraz"), D = Math.PI / 180, hy = 0.95, L = sk.L, lean = 30 * D, th = 40 * D;
  const sm = [0, hy + L.trunk * Math.cos(lean), L.trunk * Math.sin(lean)], rK = [0.087, hy - L.thigh * Math.cos(th), -L.thigh * Math.sin(th)];
  const cap = { leftHip: [-0.087, hy, 0], rightHip: [0.087, hy, 0], leftShoulder: [sm[0] - 0.2, sm[1], sm[2]], rightShoulder: [sm[0] + 0.2, sm[1], sm[2]],
    leftElbow: [sm[0] - 0.22, sm[1] - L.upperArm, sm[2]], rightElbow: [sm[0] + 0.22, sm[1] - L.upperArm, sm[2]], leftWrist: [sm[0] - 0.22, sm[1] - L.upperArm - L.forearm * 0.9, sm[2] + 0.1], rightWrist: [sm[0] + 0.22, sm[1] - L.upperArm - L.forearm * 0.9, sm[2] + 0.1],
    leftKnee: [-0.087, hy - L.thigh, 0.02], leftAnkle: [-0.087, 0.07, 0], rightKnee: rK, rightAnkle: [0.087, rK[1] + L.shank * Math.sin(th), rK[2] - L.shank * Math.cos(th)] };
  const fixed0 = SK.solveFrame(cap, sk, { mode: "direction", hand: "R", groundY: 0, pelvisPitchDeg: 0, noPitchSearch: true });
  assert.ok(fixed0.clamps.some(c => c.joint === "rightHip" && c.axis === "flexion"), "upright pelvis (r1): the back thigh is clamped at hip extension");
  const r = SK.solveFrame(cap, sk, { mode: "direction", hand: "R", groundY: 0 });
  assert.ok(Math.abs(r.pelvisPitchPriorDeg - 15) < 0.5, "split prior = half the 30° lean: " + r.pelvisPitchPriorDeg);
  assert.ok(r.pelvisPitchDeg >= 20 - 1e-6, "pelvis tips forward to " + r.pelvisPitchDeg);
  assert.ok(!r.clamps.some(c => c.joint === "rightHip" && c.axis === "flexion"), "no hip-extension clamp with the pitched pelvis");
  const a = SK.measureAngles(r.joints, sk, { pelvisPitchDeg: r.pelvisPitchDeg });
  assert.ok(Math.abs(a.trunk.flexion - (30 - r.pelvisPitchDeg)) < 1.5, "thorax flexion = lean − pitch: " + a.trunk.flexion);
  assert.equal(SK.violations(a, SK.ranges(null, "R", sk)).length, 0);
});

test("far limb behind the torso: seen from the player's right, the LEFT upper arm is drawn before the torso", () => {
  const run = runs.find(r => r.id === "sinner" && r.live && r.mode === "direction"), J = run.res[0].joints;
  const R = [J.rightShoulder[0] - J.leftShoulder[0], 0, J.rightShoulder[2] - J.leftShoulder[2]];
  const cam = SK.orthoCamera([-R[0], 0, -R[2]]);   // looking from his right toward his left (his own shoulder line)
  const names = SK.segmentsInDrawOrder(J, cam, SK.skeletonFor("sinner").radiiM).order.map(x => x.name);
  assert.ok(names.indexOf("leftUpperArm") < names.indexOf("torso") && names.indexOf("rightUpperArm") > names.indexOf("torso"), names.join(","));
});

test("handedness: both are right-handed; the solved RIGHT wrist is the high one at contact", () => {
  for (const run of runs.filter(r => r.live && r.mode === "direction")) {
    assert.equal(run.m.hand, "R", run.clip);
    const E = run.m.events, k = run.res.reduce((b, r, i) => Math.abs(r.t - E.contact) < Math.abs(run.res[b].t - E.contact) ? i : b, 0), J = run.res[k].joints;
    assert.ok(J.rightWrist[1] > J.leftWrist[1], run.clip + " right wrist higher at contact");
  }
});

test("draw order invariant: for every overlapping pair, the farther overlapping part is drawn first (all cameras, every Ryan frame)", () => {
  const run = runs.find(r => r.id === "alcaraz" && /poetry/.test(r.clip) && r.mode === "direction"), sk = SK.skeletonFor("alcaraz");
  const cams = [SK.orthoCamera([0, -1, 0], [0, 0, 1]), SK.orthoCamera([1, 0, 0]), SK.orthoCamera([0, 0, 1]), SK.lookAtCamera([0, 5, -7], [0, 1, 0], 1)];
  let pairs = 0;
  for (const r of run.res.filter((_, k) => k % 7 === 0)) for (const cam of cams) {
    const o = SK.segmentsInDrawOrder(r.joints, cam, sk.radiiM), idx = Object.fromEntries(o.order.map((x, k) => [x.name, k]));
    assert.equal(o.order.length, 14, "every segment returned, none deleted");
    for (const p of o.pairs) { pairs++; if (idx[p.far] > idx[p.near]) assert.fail(`cycle-broken pair ${p.far}/${p.near} must be rare`); }
  }
  assert.ok(pairs > 50);
});

test("left-handers: every live serve mirrored (x → −x, left ↔ right, hand L) keeps lengths, ZERO violations, and the LEFT shoulder gets the dominant 105.4", () => {
  const swap = k => k.startsWith("left") ? "right" + k.slice(4) : k.startsWith("right") ? "left" + k.slice(5) : k;
  let frames = 0;
  for (const run of runs.filter(r => r.live)) {
    const m = { ...run.m, hand: "L", frames: run.m.frames.map(f => { const J = f.joints || f.j, O = {};
      for (const k in J) { const v = J[k]; O[swap(k)] = Array.isArray(v) ? [-v[0], ...v.slice(1)] : { ...v, x: -v.x }; }
      return { ...f, joints: O, j: undefined }; }) };
    const mir = { ...run, m, res: SK.solveMotion(m, run.sk, { mode: run.mode }) };
    const r = lengthAndLimits(mir);
    assert.ok(r.maxErr <= TOL_M, run.clip + " mirrored max bone error " + r.maxErr);
    assert.equal(r.viol.length, 0, run.clip + " mirrored violations " + JSON.stringify(r.viol.slice(0, 2)));
    frames += mir.res.length;
  }
  const rg = SK.ranges(null, "L", SK.skeletonFor("alcaraz"));
  assert.ok(frames > 400);
  assert.deepEqual([rg.leftShoulder.rotation[1], rg.rightShoulder.rotation[1]], [BJ.table.dominantShoulderER.deg, 90], "left-hander: LEFT shoulder dominant 105.4, right 90");
});

/* HQ-20261207-001.PM.11 — capture-depth tie-break in segmentsInDrawOrder (TIE_DEPTH_M, GAME-DESIGN). Ryan's 333 is drawn with a thigh/calf
   depth gap of 0.52 mm top-down (MEASURED) and flipped to calf-over at ±0.5 % bone length before the tie-break (manager's sweep). With the
   frame's capture passed, a gap under TIE_DEPTH_M follows the capture's own order (thigh over, −31.1 mm), at every sweep point. */
test("capture-depth tie-break (PM.11): Ryan's 333 keeps the capture's thigh-over at bone ±0.5 %/±1 % and radii ×0.99/×1.01/×1.02; no capture = old rule", () => {
  const run = runs.find(r => r.id === "alcaraz" && /poetry/.test(r.clip) && r.mode === "direction"), sk0 = SK.skeletonFor("alcaraz");
  const cam = SK.orthoCamera([0, -1, 0], [0, 0, 1]);
  assert.equal(SK.TIE_DEPTH_M, 0.005);
  const leg = o => { const p = o.pairs.find(p => [p.far, p.near].sort().join() === "rightShank,rightThigh"), n = o.order.map(x => x.name);
    return p ? { r: n.indexOf("rightShank") > n.indexOf("rightThigh") ? "S" : "T", p } : { r: "-" }; };
  const pts = [[1, 1, 1], [0.99, 0.99, 1], [1.01, 1.01, 1], [0.99, 1, 1], [1.01, 1, 1], [1, 0.99, 1], [1, 1.01, 1], [0.995, 1, 1], [1.005, 1, 1], [1, 0.995, 1], [1, 1.005, 1],
    [0.995, 0.995, 1], [1.005, 1.005, 1], [1, 1, 0.99], [1, 1, 1.01], [1, 1, 1.02]];
  let flippedBefore = 0;
  for (const [kT, kS, rk] of pts) {
    const L = { ...sk0.L }; L.thigh *= kT; L.shank *= kS;
    const sk = Object.create(sk0, { L: { value: Object.freeze(L), enumerable: true } }), radii = Object.fromEntries(Object.entries(sk0.radiiM).map(([k, v]) => [k, v * rk]));
    const res = SK.solveMotion(run.m, sk, { mode: "direction" }), J = res[333].joints;
    const C = Object.fromEntries(Object.entries(SK.frameToLocal(run.m.frames[333], sk.heightM)).filter(([, v]) => v));
    const cap = leg(SK.segmentsInDrawOrder(C, cam, radii)), plain = leg(SK.segmentsInDrawOrder(J, cam, radii)), tb = leg(SK.segmentsInDrawOrder(J, cam, radii, { capture: C }));
    const tag = `bones thigh×${kT} shank×${kS}, radii×${rk}`;
    assert.equal(cap.r, "T", tag + ": the capture has the thigh over");
    assert.ok(plain.p && plain.p.meanDepthGap < SK.TIE_DEPTH_M, tag + ": drawn gap inside the band (" + (plain.p && plain.p.meanDepthGap) + ")");
    assert.equal(tb.r, "T", tag + ": with the capture, 333 follows the capture");
    assert.ok(tb.p.tieBreak && tb.p.tieBreak.captureGapM < 0, tag + ": decided by the tie-break");
    if (plain.r !== "T") flippedBefore++;
  }
  assert.ok(flippedBefore >= 3, "the sweep really exercises the flip (without the capture 333 flips at " + flippedBefore + " points)");
});

test("capture-depth tie-break (PM.11): follows the capture only inside the band, never outside; mirror-symmetric (left-handers); no capture or no opinion = unchanged", () => {
  const run = runs.find(r => r.id === "alcaraz" && /poetry/.test(r.clip) && r.mode === "direction"), sk = SK.skeletonFor("alcaraz");
  const cam = SK.orthoCamera([0, -1, 0], [0, 0, 1]), flipY = J => Object.fromEntries(Object.entries(J).map(([k, v]) => [k, [v[0], -v[1], v[2]]]));
  const swap = k => k.startsWith("left") ? "right" + k.slice(4) : k.startsWith("right") ? "left" + k.slice(5) : k;
  const mir = J => Object.fromEntries(Object.entries(J).map(([k, v]) => [swap(k), [-v[0], v[1], v[2]]]));
  const leg = (o, s = "right") => { const p = o.pairs.find(p => [p.far, p.near].sort().join() === `${s}Shank,${s}Thigh`), n = o.order.map(x => x.name);
    return p ? { r: n.indexOf(s + "Shank") > n.indexOf(s + "Thigh") ? "S" : "T", p, n: n.join() } : { r: "-" }; };
  const J333 = run.res[333].joints, J332 = run.res[332].joints;
  // a capture with every depth reversed and stretched ×20 about the right knee (same top-down outline, opposite order, 333 gap 0.52 → 10.4 mm) puts the calf over
  const flip20 = J => { const yk = J.rightKnee[1]; return Object.fromEntries(Object.entries(J).map(([k, v]) => [k, [v[0], yk - 20 * (v[1] - yk), v[2]]])); };
  // r2: a capture whose own gap is also under the band (plain y → −y keeps 0.52 mm) is no opinion: the drawn order stands
  assert.deepEqual(SK.segmentsInDrawOrder(J333, cam, sk.radiiM, { capture: flipY(J333) }), SK.segmentsInDrawOrder(J333, cam, sk.radiiM), "a sub-band capture gap is not followed");
  const in333 = leg(SK.segmentsInDrawOrder(J333, cam, sk.radiiM, { capture: flip20(J333) }));
  assert.equal(in333.r, "S", "333 (gap " + in333.p.meanDepthGap + " m < TIE_DEPTH_M): the capture's order is followed");
  assert.ok(in333.p.tieBreak.flipped);
  const out332 = leg(SK.segmentsInDrawOrder(J332, cam, sk.radiiM, { capture: flip20(J332) })), plain332 = leg(SK.segmentsInDrawOrder(J332, cam, sk.radiiM));
  assert.ok(out332.p.meanDepthGap >= SK.TIE_DEPTH_M, "332 gap " + out332.p.meanDepthGap + " m is outside the band");
  assert.equal(out332.r, "T"); assert.equal(out332.n, plain332.n, "outside the band the capture never overrides"); assert.ok(!out332.p.tieBreak);
  // no capture, or a capture without the leg joints (no opinion): exactly the old result
  const plain333 = SK.segmentsInDrawOrder(J333, cam, sk.radiiM);
  assert.deepEqual(SK.segmentsInDrawOrder(J333, cam, sk.radiiM, {}), plain333);
  const noLeg = Object.fromEntries(Object.entries(J333).filter(([k]) => !/Knee|Ankle/.test(k)));
  assert.deepEqual(SK.segmentsInDrawOrder(J333, cam, sk.radiiM, { capture: noLeg }), plain333);
  // mirror image (how a left-hander's frame looks): the LEFT leg gets the same decision; nothing reads handedness
  const m333 = leg(SK.segmentsInDrawOrder(mir(J333), cam, sk.radiiM, { capture: mir(flip20(J333)) }), "left");
  assert.equal(m333.r, "S"); assert.ok(m333.p.tieBreak && m333.p.tieBreak.flipped, "mirrored: decided by the tie-break on the left leg");
  assert.ok(Math.abs(m333.p.meanDepthGap - in333.p.meanDepthGap) < 1e-12, "mirrored gap identical");
});

/* HQ-20261207-001.PM.11 r1 (RETURN fix 1 + 4). FALLBACK: when the capture's own thigh/shank pair does not overlap in this camera, the capture's
   order is read from its depths at the DRAWN overlapping sample pairs. Real roster frame sinner first (roster-serves.js), direction solve, frame 7,
   top-down: drawn rightThigh/leftShank gap 4.008 mm (MEASURED), the capture's own left-shank/right-thigh pair does not overlap, capture depths
   at the drawn overlap 22.92 mm (MEASURED) → leftShank is drawn before rightThigh. Removing that fallback keeps the drawn order (test red). */
const rosterMotions = (() => { const c = { window: { ROSTER: [] } }; c.window.window = c.window; vm.createContext(c);
  for (const f of ["sinner-serve.js", "roster-serves.js", "alcaraz-poetry.js"]) vm.runInContext(readFileSync(new URL("../../serve/motion/" + f, import.meta.url), "utf8"), c);
  return c.window.SERVE_MOTIONS; })();

test("capture-depth tie-break FALLBACK (PM.11 r1): sinner first dir f7 top-down — the capture's own pair does not overlap, so its depth at the drawn overlap decides (leftShank before rightThigh)", () => {
  const sk = SK.skeletonFor("sinner"), m = rosterMotions.sinner.first, k = 7;
  const J = SK.solveMotion(m, sk, { mode: "direction" })[k].joints;
  const C = Object.fromEntries(Object.entries(SK.frameToLocal(m.frames[k], sk.heightM)).filter(([, v]) => v));
  const cam = SK.orthoCamera([0, -1, 0], [0, 0, 1]);
  const has = (o, a, b) => o.pairs.some(p => [p.far, p.near].includes(a) && [p.far, p.near].includes(b));
  const capOwn = SK.segmentsInDrawOrder(C, cam, sk.radiiM);
  assert.ok(!has(capOwn, "rightThigh", "leftShank"), "the capture's own left-shank/right-thigh pair does not overlap here (fallback needed)");
  const plain = SK.segmentsInDrawOrder(J, cam, sk.radiiM), tb = SK.segmentsInDrawOrder(J, cam, sk.radiiM, { capture: C });
  const pr = o => o.pairs.find(p => [p.far, p.near].includes("rightThigh") && [p.far, p.near].includes("leftShank"));
  assert.equal(pr(plain).far, "rightThigh", "drawn depth: rightThigh farther (gap " + pr(plain).meanDepthGap + " m)");
  assert.ok(pr(plain).meanDepthGap < SK.TIE_DEPTH_M && pr(plain).meanDepthGap > 0.003, "inside the band, near 4 mm");
  assert.ok(pr(tb).tieBreak, "decided by the tie-break");
  assert.equal(pr(tb).tieBreak.from, "capture depth at the drawn overlap", "via the fallback path");
  assert.equal(pr(tb).tieBreak.flipped, true);
  assert.ok(pr(tb).tieBreak.captureGapM > SK.TIE_DEPTH_M, "capture gap " + pr(tb).tieBreak.captureGapM + " m is a confident opinion");
  assert.equal(pr(tb).far, "leftShank", "leftShank drawn before rightThigh, as the capture's depth at the drawn overlap says");
  const n = tb.order.map(x => x.name); assert.ok(n.indexOf("leftShank") < n.indexOf("rightThigh"), n.join(","));
});

test("capture-depth tie-break SAME-SEGMENT GUARD (PM.11 r1): a thigh/thigh (or shank/shank) pair is never decided by the tie-break, even in the band — sinner first dir f24 side view", () => {
  const sk = SK.skeletonFor("sinner"), m = rosterMotions.sinner.first, k = 24;
  const J = SK.solveMotion(m, sk, { mode: "direction" })[k].joints;
  const C = Object.fromEntries(Object.entries(SK.frameToLocal(m.frames[k], sk.heightM)).filter(([, v]) => v));
  // MEASURED: drawn rightThigh/leftThigh gap 0.28 mm (right thigh farther); the capture's own order is leftThigh over rightThigh (14.2 mm)
  const pr = o => o.pairs.find(p => [p.far, p.near].includes("leftThigh") && [p.far, p.near].includes("rightThigh"));
  { const cm = SK.orthoCamera([-1, 0, 0]);   // side view from his right: in this camera the capture puts the left thigh farther
    const capOwn = pr(SK.segmentsInDrawOrder(C, cm, sk.radiiM)), plain = pr(SK.segmentsInDrawOrder(J, cm, sk.radiiM)), tb = pr(SK.segmentsInDrawOrder(J, cm, sk.radiiM, { capture: C }));
    assert.equal(capOwn.far, "leftThigh", "capture: leftThigh farther");
    assert.ok(plain.meanDepthGap < SK.TIE_DEPTH_M, "drawn thigh/thigh gap " + plain.meanDepthGap + " m is in the band");
    assert.equal(plain.far, "rightThigh");
    assert.ok(!tb.tieBreak, "thigh/thigh is not a tie-break pair");
    assert.equal(tb.far, "rightThigh", "drawn order kept: the capture never decides a same-segment pair");
  }
});
