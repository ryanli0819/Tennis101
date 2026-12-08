// HQ-20261207-001.PM.12 — LEFTY BACK-LEG LOCK. Modelled on Alcaraz's r4 lock ("Ryan's case", src/body/test/skeleton.test.mjs): a folded back leg
// at the landing is drawn calf OVER thigh from the back leg's own side and from the game's behind cameras. The three left-handers' own serve clips
// have no landing fold (no frame with knee flexion >= 100 deg except Shelton f5 at 117, a front leg), so the lock uses a MIRRORED CAPTURE:
// Alcaraz's real landing (alcaraz-poetry.js, frames 325-342) with x -> -x, left <-> right and hand "L" (the recipe of the 'left-handers' test in
// skeleton.test.mjs), solved onto each lefty's OWN bone table. The mirror of a right-hander's back (RIGHT) leg is the LEFT leg.
// The lefty set comes ONLY from HANDEDNESS.lefty(id). Run: node --test src/body/test/lefty-backleg.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { ryanCams } from "../tools/evidence.mjs";
const require = createRequire(import.meta.url);
const SK = require("../skeleton.js"), HAND = require("../../players/handedness.js"), GP = require("../gallery-pose.js"), GS = require("../gallery-skeletons.js");
GP.registerSkeletons(GS.source, GS.entries);   // the 20 non-main tables (Shelton, Tien and Nadal among them); once per process
const rosterMotions = (() => { const c = { window: { ROSTER: [] } }; c.window.window = c.window; vm.createContext(c);
  for (const f of ["sinner-serve.js", "roster-serves.js", "alcaraz-poetry.js"]) vm.runInContext(readFileSync(new URL("../../serve/motion/" + f, import.meta.url), "utf8"), c);
  return c.window.SERVE_MOTIONS; })();
const EXPECTED_LEFTIES = ["nadal", "shelton", "tien"];
const LEFTIES = HAND.ids.filter(id => HAND.lefty(id));            // the ONLY source of "who is a lefty"
const skOf = id => SK.skeletonFor(id) || GP.skeletonOf(id);
const swap = k => k.startsWith("left") ? "right" + k.slice(4) : k.startsWith("right") ? "left" + k.slice(5) : k;
const mirrorClip = m => ({ ...m, hand: "L", frames: m.frames.map(f => { const J = f.joints || f.j, O = {};
  for (const k in J) { const v = J[k]; O[swap(k)] = Array.isArray(v) ? [-v[0], ...v.slice(1)] : { ...v, x: -v.x }; } return { ...f, joints: O, j: undefined }; }) });
const POETRY = rosterMotions.alcaraz.first;   // the landing is frames 325-342; right (back) leg folded in the original
const FOLD_DEG = 120, F0 = 325, F1 = 342;
const CAMS = ["slantLeft", "serveCam", "broadcast"];   // the back (LEFT) leg's own side + the game's behind cameras (Alcaraz's r4 lock uses slantRight, serveCam, broadcast)
// frames pinned per player (all three: the deepest overlaps of the fold plateau, all three cameras overlap; chosen from tools/explore2.mjs, see REPORT):
const PINNED = { shelton: [332, 333], tien: [332, 333], nadal: [332, 333] };
const MIN_OVERLAPS = { shelton: 30, tien: 29, nadal: 16 };   // MEASURED overlapping (folded frame x camera) cases, frames 325-342, 3 cameras; counted with and without opts.capture
const MIN_GAP_MM = 50, MIN_PEN_MM = 20;   // GAME-DESIGN margins for the pinned frames (10 x TIE_DEPTH_M; 20 mm of real screen penetration). MEASURED minima over the 17-point sweep: gap 104 mm, penetration 28.6 mm
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]);
// drawn thigh/shank of the LEFT leg in one camera: order, signed gap (mm, + = thigh farther = calf over), deepest sample-pair penetration (mm; same overlap rule as segmentsInDrawOrder)
function leftLeg(J, cam, radii, opts) {
  const o = SK.segmentsInDrawOrder(J, cam, radii, opts), n = o.order.map(x => x.name);
  const p = o.pairs.find(p => [p.far, p.near].includes("leftThigh") && [p.far, p.near].includes("leftShank"));
  if (!p) return { ov: false };
  const K = J.leftKnee, lim0 = 1.6 * Math.max(radii.thigh, radii.shank), N = 9;
  const pts = (a, b) => Array.from({ length: N + 1 }, (_, k) => a.map((v, i) => v + (b[i] - v) * k / N));
  let pen = -Infinity;
  for (const a of pts(J.leftHip, K)) { if (len(sub(a, K)) < lim0) continue; const qa = cam.project(a);
    for (const b of pts(K, J.leftAnkle)) { if (len(sub(b, K)) < lim0) continue; const qb = cam.project(b);
      const lim = radii.thigh * qa.s + radii.shank * qb.s, d = Math.hypot(qa.x - qb.x, qa.y - qb.y); if (d < lim) pen = Math.max(pen, 2 * (lim - d) / (qa.s + qb.s)); } }
  return { ov: true, shankOver: n.indexOf("leftShank") > n.indexOf("leftThigh"), gapMm: (p.far === "leftThigh" ? 1 : -1) * p.meanDepthGap * 1000, penMm: pen * 1000, tieBreak: p.tieBreak || null };
}
const solved = {};   // id -> { sk, m, res }
const solveLefty = id => solved[id] || (solved[id] = (() => { const sk = skOf(id), m = mirrorClip(POETRY); return { sk, m, res: SK.solveMotion(m, sk, { mode: "direction" }) }; })());
const capOf = (m, k, sk) => Object.fromEntries(Object.entries(SK.frameToLocal(m.frames[k], sk.heightM)).filter(([, v]) => v));

test("GUARD: the lefty set is exactly Shelton, Tien and Nadal, taken from HANDEDNESS.lefty — no one else, nobody missing", () => {
  assert.deepEqual([...LEFTIES].sort(), EXPECTED_LEFTIES, "HANDEDNESS.lefty says: " + LEFTIES.join(","));
  assert.deepEqual([...HAND.ids].sort(), Object.keys(rosterMotions).sort(), "the 22 handedness rows are the 22 roster pros");
  assert.equal(HAND.ids.length, 22);
  assert.deepEqual(Object.keys(PINNED).sort(), EXPECTED_LEFTIES, "a pinned lock for each lefty and nobody else");
  for (const id of HAND.ids) for (const c of Object.keys(rosterMotions[id])) assert.equal(rosterMotions[id][c].hand, HAND.lefty(id) ? "L" : "R", id + " " + c + ": the clip's hand tag agrees with HANDEDNESS");
  assert.equal(HAND.lefty("alcaraz"), false, "the source clip is a right-hander's (its back leg is the RIGHT leg, so the mirror's is the LEFT)");
});

test("mirrored-capture property: a lefty's mirrored landing is the exact mirror image of the right-hander solve on the same bones (frames 325-342, every joint); the back leg is the LEFT leg", () => {
  for (const id of LEFTIES) { const { sk, res } = solveLefty(id), plain = SK.solveMotion(POETRY, sk, { mode: "direction" });
    let worst = 0;
    for (let k = F0; k <= F1; k++) { const a = plain[k].joints, b = res[k].joints;
      for (const n in a) { if (!a[n] || !b[swap(n)]) continue; worst = Math.max(worst, Math.hypot(a[n][0] + b[swap(n)][0], a[n][1] - b[swap(n)][1], a[n][2] - b[swap(n)][2])); } }
    assert.ok(worst < 1e-9, id + ": mirror image to " + worst + " m");
    const rg = SK.ranges(null, "L", sk);   // a left-hander's limits (dominant LEFT shoulder)
    for (let k = F0; k <= F1; k++) assert.equal(SK.violations(SK.measureAngles(res[k].joints, sk, { pelvisPitchDeg: res[k].pelvisPitchDeg }), rg).length, 0, `${id} f${k}: no joint limit is violated (no illegal knee/hip bend) by the mirrored landing`);
    for (let k = 330; k <= 339; k++) { const J = res[k].joints, A = SK.measureAngles(J, sk, { pelvisPitchDeg: res[k].pelvisPitchDeg });
      assert.ok(A.leftKnee.flexion >= FOLD_DEG, `${id} f${k}: the LEFT knee is folded (${A.leftKnee.flexion.toFixed(1)} deg)`);
      assert.ok(A.rightKnee.flexion < FOLD_DEG, `${id} f${k}: the right knee is not (${A.rightKnee.flexion.toFixed(1)} deg)`);
      assert.ok(J.leftAnkle[2] < J.rightAnkle[2], `${id} f${k}: the left ankle trails (z = into the court): ${J.leftAnkle[2].toFixed(3)} < ${J.rightAnkle[2].toFixed(3)}`); }
  }
});

test("LEFTY BACK-LEG LOCK (pinned frames): the folded LEFT leg is drawn calf over thigh from its own side and the game's behind cameras, with a real overlap, with AND without opts.capture", () => {
  for (const id of LEFTIES) { const { sk, m, res } = solveLefty(id);
    for (const k of PINNED[id]) { const C = capOf(m, k, sk), cams = ryanCams(res[k].hipMid);
      for (const cn of CAMS) { const tag = `${id} f${k} ${cn}`, a = leftLeg(res[k].joints, cams[cn], sk.radiiM), b = leftLeg(res[k].joints, cams[cn], sk.radiiM, { capture: C });
        assert.ok(a.ov, tag + ": thigh and calf overlap on screen");
        assert.ok(a.shankOver, tag + ": calf drawn OVER the thigh without a capture");
        assert.ok(a.gapMm >= MIN_GAP_MM, tag + ": drawn depth gap " + a.gapMm.toFixed(1) + " mm >= " + MIN_GAP_MM + " (a real order, not a tie)");
        assert.ok(a.penMm >= MIN_PEN_MM, tag + ": penetration " + a.penMm.toFixed(1) + " mm >= " + MIN_PEN_MM + " (a real overlap, not a graze)");
        assert.ok(b.shankOver && !b.tieBreak, tag + ": the same with opts.capture, and the PM.11 tie-break is not what decides it"); } } }
});

test("LEFTY BACK-LEG LOCK (property over the whole fold): on every folded frame of the landing, wherever the left thigh and calf overlap in those cameras, the calf is over — and the overlap exists often enough to mean something", () => {
  for (const id of LEFTIES) { const { sk, m, res } = solveLefty(id); let overlaps = 0, frames = 0;
    for (let k = F0; k <= F1; k++) { const A = SK.measureAngles(res[k].joints, sk, { pelvisPitchDeg: res[k].pelvisPitchDeg }); if (A.leftKnee.flexion < FOLD_DEG) continue; frames++;
      const C = capOf(m, k, sk), cams = ryanCams(res[k].hipMid);
      for (const cn of CAMS) for (const opts of [undefined, { capture: C }]) { const a = leftLeg(res[k].joints, cams[cn], sk.radiiM, opts);
        if (!a.ov) continue; overlaps++; assert.ok(a.shankOver, `${id} f${k} ${cn}${opts ? " +capture" : ""}: calf over thigh (gap ${a.gapMm.toFixed(1)} mm, penetration ${a.penMm.toFixed(1)} mm)`); } }
    assert.ok(frames >= 10, id + ": folded frames " + frames); assert.ok(overlaps >= 2 * MIN_OVERLAPS[id], id + ": overlapping cases " + overlaps + " (a lock over fewer cases than measured means the overlap moved)"); }
});
