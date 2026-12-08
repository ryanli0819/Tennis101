// node --test src/players/segment-paint.test.mjs — HQ-20261117-002.PM.1 paint: draw order + near-tie hysteresis.
// Ryan's case = alcaraz-poetry first serve, frames 325–342, solved in direction mode (= the in-page mode) by the Body Motion
// Engineer's skeleton, cameras = src/body/tools/evidence.mjs ryanCams (topDown, slantRight).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const SK = require("../body/skeleton.js");
const SP = require("./segment-paint.js");
const { liveMotions } = await import("../body/tools/load-motions.mjs");
const { ryanCams } = await import("../body/tools/evidence.mjs");

const m = liveMotions().alcaraz[0].m, sk = SK.skeletonFor("alcaraz");
const res = SK.solveMotion(m, sk, { mode: "direction" });
const legPair = o => o.pairs.find(p => [p.far, p.near].includes("rightThigh") && [p.far, p.near].includes("rightShank"));
const calfOver = names => names.indexOf("rightShank") > names.indexOf("rightThigh");
function run(view, f0, f1, o = {}) {
  SP.reset("t");
  const rows = [];
  for (let k = f0; k <= f1; k++) {
    const r = res[k], cam = ryanCams(r.hipMid)[view];
    const out = SP.order(r.joints, cam, sk.radiiM, { player: "t", view, camKey: o.camKey ? o.camKey(k) : view, thr: o.thr });
    const pr = legPair(out);
    rows.push({ k, overlap: !!pr, calf: calfOver(out.names), rawCalf: calfOver(out.raw), gap: pr ? pr.meanDepthGap : null, held: pr ? pr.held : false, out });
  }
  return rows;
}

test("threshold is the stated GAME-DESIGN value (0.02 m) and the API is pinned", () => {
  assert.equal(SP.HYST_M, 0.02);
  assert.equal(SP.API, 1);
});

test("no state → exactly the skeleton's own order, every segment kept (hidden ones drawn first, not deleted)", () => {
  for (const view of ["topDown", "slantRight"]) for (let k = 325; k <= 342; k++) {
    const r = res[k], cam = ryanCams(r.hipMid)[view];
    const ref = SK.segmentsInDrawOrder(r.joints, cam, sk.radiiM).order.map(x => x.name);
    const o = SP.order(r.joints, cam, sk.radiiM);
    assert.deepEqual(o.names, ref, `${view} f${k}`);
    assert.equal(o.names.length, 14, "13 limb segments + torso");
  }
});

// RE-LOCKED r5 (HQ-20261207-001.PM.8), base main 2ab1abe, skeleton NOSE_TO_ANKLE_H 0.87 (Ryan's anchor, final). The r4 locks (17752c1) stopped
// matching from 4f7dfd8 on (0.90 → 0.87). WHAT EACH TEST PROTECTS (80d3de2, d0c4c78): (1) a leg order that never flickers on Ryan's frames and a
// near-tie that the paint HOLDS; (2) the same near-tie flickers with hysteresis off, so the test can fail; (3) state is per player / per view and resets
// on a camera change. All gaps below are MEASURED on 2ab1abe (node tools/scan.mjs in the PM.8 work dir), 4 decimals, metres:
//  - alcaraz poetry first serve, topDown, thigh/calf, frames 330–334: 0.0898 / 0.0534 / 0.0113 / 0.0005 / 0.0136; thigh over on all five, raw AND painted.
//    Frame 333 (0.0005 m < HYST_M) is locked like the others: raw order thigh-over, held=false, gap 0.0005 m. Re-locking after a skeleton change is this
//    file's convention (r4 did the same), so no special case.
//  - the r4 near-tie, rightUpperArm vs torso at frames 150–170 (162/163 flip), NO LONGER EXISTS on topDown: there is no arm/torso overlap on 150–170 there.
//    From the side (slantRight) the pair DOES overlap on f150–158 (gap 0.0851–0.0860 m, firm, torso far, nothing held), and it does not overlap on 159–170.
//    It is replaced by the first near-tie blip the capture-driven skeleton has with a firm order on both sides: sinner first serve (sinner[0]),
//    slantRight, leftThigh/rightThigh: 19 rightThigh far (gap 0.0594, firm) → 20 the skeleton alone puts leftThigh far (gap 0.0068 < HYST_M)
//    → 21 rightThigh far again (0.0684, firm). A one-frame blip; hysteresis keeps rightThigh far. Plus a clip-wide invariant (below) that needs no frame numbers.
const near4 = (a, b) => Math.abs(a - b) < 5e-5;   // the gaps are locked to the 4 decimals they were measured and reported at
const mSin = liveMotions().sinner[0].m, skS = SK.skeletonFor("sinner"), resS = SK.solveMotion(mSin, skS, { mode: "direction" });
const thighPair = o => o.pairs.find(p => [p.far, p.near].includes("leftThigh") && [p.far, p.near].includes("rightThigh"));
const thighFar = names => (names.indexOf("leftThigh") < names.indexOf("rightThigh") ? "leftThigh" : "rightThigh");
function runThigh(f0, f1, o = {}) {   // sinner first serve, slantRight
  SP.reset("t");
  const rows = [];
  for (let k = f0; k <= f1; k++) {
    const r = resS[k], cam = ryanCams(r.hipMid).slantRight;
    const out = SP.order(r.joints, cam, skS.radiiM, { player: "t", view: "slantRight", camKey: "slantRight", thr: o.thr });
    const pr = thighPair(out);
    rows.push({ k, overlap: !!pr, far: pr ? thighFar(out.names) : null, rawFar: pr ? thighFar(out.raw) : null, gap: pr ? pr.meanDepthGap : null, held: pr ? pr.held : false });
  }
  return rows;
}
const swapLR = n => n.replace(/^left/, "\0").replace(/^right/, "left").replace(/^\0/, "right");
const mirrorJ = J => { const o = {}; for (const k in J) { const v = J[k]; o[swapLR(k)] = v ? [-v[0], v[1], v[2]] : v; } return o; };

test("Ryan's case from above, 330–335: the thigh/calf order never flickers (330–334 thigh over, as captured); a near-tie blip is held (sinner 20); the hold invariant and the mirrored side", () => {
  const rows = run("topDown", 325, 342).filter(r => r.k >= 330 && r.k <= 335);
  const ov = rows.filter(r => r.overlap);
  assert.deepEqual(ov.map(r => r.k), [330, 331, 332, 333, 334], "330–334 overlap, 335 does not");
  assert.equal(new Set(ov.map(r => r.calf)).size, 1, "one order across every overlapping frame 330–335");
  assert.equal(ov[0].calf, false, "thigh over, as the capture's own depth has it on 330–334");
  const want = { 330: 0.0898, 331: 0.0534, 332: 0.0113, 333: 0.0005, 334: 0.0136 };
  for (const r of ov) {
    assert.equal(r.rawCalf, false, `f${r.k}: the skeleton alone is thigh over too`);
    assert.equal(r.held, false, `f${r.k}: nothing to hold`);
    assert.ok(near4(r.gap, want[r.k]), `f${r.k} gap ${r.gap} vs ${want[r.k]}`);
  }
  // the hold: a one-frame blip with a firm order on both sides (sinner first serve, slantRight, leftThigh/rightThigh)
  const th = runThigh(17, 23).filter(r => r.k >= 18 && r.k <= 22);
  assert.ok(th.every(r => r.overlap), "thigh/thigh overlap 18–22");
  assert.equal(new Set(th.map(r => r.far)).size, 1, "one thigh order across 18–22");
  assert.equal(th[0].far, "rightThigh", "rightThigh far, as the firm frames have it");
  const t20 = th.find(r => r.k === 20);
  assert.equal(t20.rawFar, "leftThigh", "f20: the skeleton alone flips to leftThigh far…");
  assert.ok(t20.gap < SP.HYST_M, "f20: …by less than the threshold");
  assert.equal(t20.held, true, "f20: …and the paint holds rightThigh far");
  assert.ok(near4(t20.gap, 0.0068), "f20 gap as measured");
  assert.ok(near4(th.find(r => r.k === 19).gap, 0.0594) && near4(th.find(r => r.k === 21).gap, 0.0684), "19 and 21 are firm (≥ threshold) frames");
  assert.ok(th.find(r => r.k === 19).gap >= SP.HYST_M && th.find(r => r.k === 21).gap >= SP.HYST_M);
  // the invariant behind the hold, with no frame numbers: on every frame of both captured serves, in both views, a pair's painted order changes
  // only when the new order's gap is at least HYST_M (this is what an arm/torso blip anywhere in the clip would have to satisfy too)
  for (const [mo, kk, id] of [[res, sk, "a"], [resS, skS, "s"]]) for (const view of ["topDown", "slantRight"]) {
    SP.reset("inv" + id); const last = new Map();
    for (let k = 0; k < mo.length; k++) {
      const out = SP.order(mo[k].joints, ryanCams(mo[k].hipMid)[view], kk.radiiM, { player: "inv" + id, view, camKey: view });
      for (const pr of out.pairs) { const key = SP.pairKey(pr.far, pr.near), prev = last.get(key);
        if (prev && prev !== pr.far) assert.ok(pr.meanDepthGap >= SP.HYST_M, `${id} ${view} f${k} ${key}: painted order changed at gap ${pr.meanDepthGap} < HYST_M`);
        last.set(key, pr.far); }
    }
  }
  // the mirrored side (left-handers: Shelton, Tien, Nadal): the same frames with left/right swapped and x negated give the mirrored order
  const flip = { topDown: "topDown", slantRight: "slantLeft" };
  for (const [mo, kk] of [[res, sk], [resS, skS]]) for (const view of ["topDown", "slantRight"]) for (let k = 0; k < mo.length; k++) {
    const r = mo[k], a = SP.order(r.joints, ryanCams(r.hipMid)[view], kk.radiiM).names.map(swapLR);
    const b = SP.order(mirrorJ(r.joints), ryanCams([-r.hipMid[0], r.hipMid[1], r.hipMid[2]])[flip[view]], kk.radiiM).names;
    assert.deepEqual(b, a, `mirrored f${k} ${view}`);
  }
});

// RE-POINTED r5 (HQ-20261207-001.PM.8). The r4 arm/torso flicker 161 → 162 → 164 is gone with the overlap. Now (sinner first serve, slantRight,
// thighs, MEASURED 2ab1abe): at thr 0 the order goes rightThigh far 19 (gap 0.0594) → leftThigh far 20 (0.0068) → rightThigh far 21 (0.0684),
// i.e. it flickers twice in 3 frames; with HYST_M it is rightThigh far throughout (test above).
test("without hysteresis (thr 0) the thigh/thigh order DOES flicker 19 → 20 → 21 (the test can fail)", () => {
  const rows = runThigh(17, 23, { thr: 0 });
  const at = k => rows.find(r => r.k === k);
  assert.equal(at(19).far, "rightThigh"); assert.equal(at(20).far, "leftThigh"); assert.equal(at(21).far, "rightThigh");
  assert.notEqual(at(19).far, at(20).far); assert.notEqual(at(20).far, at(21).far);
});

test("a real swap goes through when the gap is large (≥ threshold)", () => {
  // synthetic leg seen from straight above (local coords, y = up): the thigh lies low, the shank crosses OVER it 0.2 m higher
  const cam = SK.orthoCamera([0, -1, 0], [0, 0, 1]);
  const base = { leftShoulder: [-0.2, 1.0, -0.6], rightShoulder: [0.2, 1.0, -0.6], leftHip: [-0.09, 0.5, -0.3], rightHip: [0.09, 0.5, 0],
    leftKnee: [-0.09, 0.3, -0.3], leftAnkle: [-0.09, 0.05, -0.3], nose: [0, 1.2, -0.5] };
  const over = { ...base, rightKnee: [0.6, 0.5, 0], rightAnkle: [0.15, 0.25, -0.05] };    // thigh flat at 0.5 m, calf folded back UNDER it → thigh over
  const under = { ...base, rightKnee: [0.6, 0.5, 0], rightAnkle: [0.15, 0.75, -0.05] };   // calf folded back ABOVE it (0.25 m higher) → calf over
  SP.reset("s");
  const o1 = SP.order(over, cam, sk.radiiM, { player: "s", view: "v", camKey: "v" });
  const p1 = legPair(o1); assert.ok(p1, "overlap"); assert.equal(calfOver(o1.names), false);
  const o2 = SP.order(under, cam, sk.radiiM, { player: "s", view: "v", camKey: "v" });
  const p2 = legPair(o2); assert.ok(p2.meanDepthGap >= SP.HYST_M, "large gap");
  assert.equal(p2.held, false); assert.equal(calfOver(o2.names), true, "swapped: calf over");
});

test("hold(): keeps the previous order only below the threshold", () => {
  const st = { pairs: new Map() };
  SP.hold(st, [{ far: "A", near: "B", meanDepthGap: 0.05 }]);
  assert.equal(SP.hold(st, [{ far: "B", near: "A", meanDepthGap: 0.019 }])[0].far, "A", "0.019 < 0.02 → held");
  assert.equal(SP.hold(st, [{ far: "B", near: "A", meanDepthGap: 0.02 }])[0].far, "B", "0.02 → swaps");
  assert.equal(SP.hold(st, [{ far: "A", near: "B", meanDepthGap: 0.001 }])[0].far, "B", "now B far is held");
});

// RE-POINTED r5 (HQ-20261207-001.PM.8). Frame 162 (arm/torso, r4) has no overlap now; the reset is shown on sinner first serve frame 20 (slantRight, thighs):
// fresh leftThigh far (raw, gap 0.0068 m) / held rightThigh far / after a camera change leftThigh far, resets ≥ 1. MEASURED at 2ab1abe.
test("state is per player and per view, and resets on camera change", () => {
  runThigh(15, 19);                                           // player "t" leaves rightThigh-far in its state
  const r = resS[20], cam = ryanCams(r.hipMid).slantRight, o = { view: "slantRight", camKey: "slantRight" };
  const other = SP.order(r.joints, cam, skS.radiiM, { ...o, player: "u" });
  assert.equal(thighFar(other.names), "leftThigh", "another player starts fresh");
  const same = SP.order(r.joints, cam, skS.radiiM, { ...o, player: "t" });
  assert.equal(thighFar(same.names), "rightThigh", "same player, same camera: held");
  const view2 = SP.order(r.joints, cam, skS.radiiM, { player: "t", view: "inset", camKey: "slantRight" });
  assert.equal(thighFar(view2.names), "leftThigh", "same player, another view starts fresh");
  runThigh(15, 19);
  const moved = SP.order(r.joints, cam, skS.radiiM, { player: "t", view: "slantRight", camKey: "otherCam" });
  assert.equal(moved.resets >= 1, true); assert.equal(thighFar(moved.names), "leftThigh", "camera changed → fresh order");
});

test("extras: the skull follows the neck; a racket behind the torso is drawn before it even if the hand is in front", () => {
  const cam = SK.orthoCamera([0, 0, 1], [0, 1, 0]);           // looking along +z (forward): depth = z, farther = larger z
  const J = { leftShoulder: [-0.2, 1.4, 0], rightShoulder: [0.2, 1.4, 0], leftHip: [-0.09, 0.9, 0], rightHip: [0.09, 0.9, 0],
    leftKnee: [-0.09, 0.45, 0], rightKnee: [0.09, 0.45, 0], leftAnkle: [-0.09, 0.05, 0], rightAnkle: [0.09, 0.05, 0],
    leftElbow: [-0.3, 1.15, 0], leftWrist: [-0.3, 0.9, 0], rightElbow: [0.3, 1.2, -0.15], rightWrist: [0.25, 1.05, -0.3], rightIndex: [0.22, 1.0, -0.35], nose: [0, 1.62, -0.12] };
  const racket = [0.12, 0.22, 0.32, 0.42, 0.52, 0.62].map(t => ({ p: [0.25 - 0.3 * t, 1.05 - 0.1 * t, -0.3 + 0.9 * t], r: t < 0.36 ? 0.025 : 0.13 }));   // grip in front, head behind the back
  const o = SP.order(J, cam, sk.radiiM, { extras: [{ name: "head", anchor: "neck", samples: [{ p: [0, 1.62, -0.02], r: 0.19 }] }, { name: "racket", anchor: "rightHand", skip: ["rightForearm"], samples: racket }] });
  assert.ok(o.names.indexOf("head") > o.names.indexOf("neck"));
  assert.ok(o.names.indexOf("racket") < o.names.indexOf("torso"), "racket head behind the back → before the torso");
  assert.ok(o.names.indexOf("rightHand") > o.names.indexOf("torso"), "the hand in front stays after the torso");
  assert.equal(o.names.length, o.raw.length + 2, "every segment + skull + racket");
});
