// HQ-20261207-001.PM.18 — LEFTY TOE MIRROR SYMMETRY. A left-hander's solve must be the exact mirror image of the right-hand solve of the same capture
// on the same bones, toes included. Before this fix the ground clamp's toe turn (skeleton.js, "GROUND") broke a tie between the two equal turns by
// trying +turn first; a mirrored capture has the heading az -> PI - az, so the mirror picked the other foot: Alcaraz poetry f182 on Shelton's bones
// 165.7 mm, on Nadal's 80.0 mm at the toe (MEASURED; PM.12 measured 0.17 m / 0.08 m). The tie is now mirror-invariant (see skeleton.js).
// SYMMETRY (the PM.12 measurement): solve clip C with its own hand tag, and solve mirror(C) (x -> -x, left <-> right, hand flipped) on the SAME
// skeleton; joint n of the first must equal joint partner(n) of the second with x negated. Tolerance 1 mm (GAME-DESIGN, manager).
// Who is a lefty comes ONLY from HANDEDNESS.lefty(id). Run: node --test src/body/test/lefty-toe.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const require = createRequire(import.meta.url);
const SK = require("../skeleton.js"), HAND = require("../../players/handedness.js"), GP = require("../gallery-pose.js"), GS = require("../gallery-skeletons.js");
GP.registerSkeletons(GS.source, GS.entries);   // the 20 non-main bone tables (Shelton, Tien and Nadal among them); once per process
const MOT = (() => { const c = { window: { ROSTER: [] } }; c.window.window = c.window; vm.createContext(c);
  for (const f of ["sinner-serve.js", "roster-serves.js", "alcaraz-poetry.js"]) vm.runInContext(readFileSync(new URL("../../serve/motion/" + f, import.meta.url), "utf8"), c);
  return c.window.SERVE_MOTIONS; })();
const LEFTIES = HAND.ids.filter(id => HAND.lefty(id)), RIGHTIES = HAND.ids.filter(id => !HAND.lefty(id));
const TOL_M = 0.001, MODES = ["direction", "image"];
const skOf = id => SK.skeletonFor(id) || GP.skeletonOf(id);
const swap = k => k.startsWith("left") ? "right" + k.slice(4) : k.startsWith("right") ? "left" + k.slice(5) : k;
const mirror = m => ({ ...m, hand: m.hand === "L" ? "R" : "L", frames: m.frames.map(f => { const J = f.joints || f.j, O = {};
  for (const k in J) { const v = J[k]; O[swap(k)] = Array.isArray(v) ? [-v[0], ...v.slice(1)] : { ...v, x: -v.x }; } return { ...f, joints: O, j: undefined }; }) });
// worst mirror deviation of every frame: { toe, any, at }
function symmetry(m, sk, mode) {
  const a = SK.solveMotion(m, sk, { mode }), b = SK.solveMotion(mirror(m), sk, { mode }); let toe = 0, any = 0, at = null, turns = 0;
  a.forEach((r, k) => { for (const n in r.joints) { const p = r.joints[n], q = b[k].joints[swap(n)]; if (!p || !q) continue; const d = Math.hypot(p[0] + q[0], p[1] - q[1], p[2] - q[2]);
      if (d > any) { any = d; at = { k, n }; } if (/Toe$/.test(n)) toe = Math.max(toe, d); }
    for (const s of ["left", "right"]) { const t = r.toeTurnDeg[s], u = b[k].toeTurnDeg[s === "left" ? "right" : "left"];
      if (t != null || u != null) { turns++; assert.equal(t, u == null ? u : -u, `frame ${k} ${s}: the ground clamp turned the toe ${t} deg here and ${u} deg in the mirror (must be the opposite turn)`); } } });
  return { toe, any, at, frames: a.length, turns };
}

test("GUARD: the lefty set is Shelton, Tien and Nadal, from HANDEDNESS.lefty only", () => {
  assert.deepEqual([...LEFTIES].sort(), ["nadal", "shelton", "tien"]);
  for (const id of LEFTIES) for (const c of Object.keys(MOT[id])) assert.equal(MOT[id][c].hand, "L", id + " " + c);
});

test("toe mirror symmetry (the PM.12 measurement): Alcaraz's real poetry serve, as is and mirrored, on each lefty's OWN bones — every frame, both modes, toes (and every joint) within 1 mm; the ground clamp's toe turn is mirror-opposite", () => {
  let turns = 0;
  for (const id of LEFTIES) for (const mode of MODES) { const r = symmetry(MOT.alcaraz.first, skOf(id), mode); turns += r.turns;
    assert.ok(r.toe <= TOL_M, `${id} ${mode}: toe mirror deviation ${(r.toe * 1000).toFixed(3)} mm (frame ${r.at && r.at.k})`);
    assert.ok(r.any <= TOL_M, `${id} ${mode}: worst joint ${r.at && r.at.n} ${(r.any * 1000).toFixed(3)} mm at frame ${r.at && r.at.k}`); }
  assert.ok(turns > 0, "the ground clamp's toe turn is exercised (" + turns + " turned toes)");
  // WHICH of the two equal turns (the tie order, not only its symmetry): the frame where the old order broke the mirror, as is (hand R). MEASURED after the fix:
  // both 26-deg turns fit on Shelton's bones, ankle margins 0.335 deg (-26) vs 0.122 deg (+26) -> -26 (the old order took +26); on Nadal's -14 (old +14); Tien's lies flat (no turn).
  const PIN = { shelton: { left: -26 }, nadal: { left: -14 }, tien: {} };
  for (const id of LEFTIES) assert.deepEqual({ ...SK.solveMotion(MOT.alcaraz.first, skOf(id), { mode: "direction" })[182].toeTurnDeg }, PIN[id], id + " f182: the turn with the larger ankle margin");
});

test("toe mirror symmetry on the lefties' OWN real clips (every clip, every frame, both modes): his clip vs its mirror image solved as a right-hander's, within 1 mm", () => {
  for (const id of LEFTIES) for (const c of Object.keys(MOT[id])) for (const mode of MODES) { const r = symmetry(MOT[id][c], skOf(id), mode);
    assert.ok(r.toe <= TOL_M && r.any <= TOL_M, `${id} ${c} ${mode}: toe ${(r.toe * 1000).toFixed(3)} mm, worst joint ${(r.any * 1000).toFixed(3)} mm`); }
});

test("right-handers (and lefties) unchanged on their own clips and bones: pose fingerprint per pro equals the one MEASURED on the base 7a131800 before the fix", () => {
  // sum over his clips (sorted), both modes, every frame and joint (sorted) of x + 2y + 3z in metres, and the count of joints: tools/fingerprint.mjs, base 7a131800
  const BASE = {"zverev":[5170.284938059,2516],"sinner":[4104.045752224,2074],"alcaraz":[33083.647656354,12648],"shelton":[4577.317766553,2176],"medvedev":[4092.277386303,2176],"cobolli":[4115.751793199,2278],"fils":[5385.224098919,3060],"tiafoe":[4300.993628451,2312],"de-minaur":[5780.039761627,2244],"jodar":[4575.114316688,2482],"djokovic":[5009.391774313,2244],"fritz":[3770.518827362,2040],"auger-aliassime":[6255.100301996,2992],"paul":[4299.742281543,2142],"lehecka":[4002.729899998,1938],"mensik":[5974.980720716,2312],"davidovich-fokina":[4791.831752518,2210],"nakashima":[4527.62992012,2176],"tien":[4510.845740816,2482],"federer":[4278.964101833,2074],"nadal":[3622.157042863,2176],"kyrgios":[4939.062913461,2142]};
  assert.equal(RIGHTIES.length, 19);
  for (const id of HAND.ids) { let s = 0, n = 0;
    for (const c of Object.keys(MOT[id]).sort()) for (const mode of MODES) for (const r of SK.solveMotion(MOT[id][c], skOf(id), { mode })) for (const k of Object.keys(r.joints).sort()) { const v = r.joints[k]; s += v[0] + 2 * v[1] + 3 * v[2]; n++; }
    assert.equal(n, BASE[id][1], id + ": joint count"); assert.ok(Math.abs(s - BASE[id][0]) < 1e-6, `${id}: fingerprint ${s.toFixed(9)} vs base ${BASE[id][0]}`); }
});

test("no illegal bend, no stretched bone: the 3 lefties' own clips and the mirrored poetry serve (hand L limits), every frame, both modes — 0 limit violations, thigh, shank and foot at their fixed length", () => {
  for (const id of LEFTIES) { const sk = skOf(id), rg = SK.ranges(null, "L", sk);
    for (const m of [...Object.keys(MOT[id]).map(c => MOT[id][c]), mirror(MOT.alcaraz.first)]) for (const mode of MODES) SK.solveMotion(m, sk, { mode }).forEach((r, k) => {
      assert.equal(SK.violations(SK.measureAngles(r.joints, sk, { pelvisPitchDeg: r.pelvisPitchDeg }), rg).length, 0, `${id} f${k} ${mode}: a joint limit is violated`);
      const L = SK.boneLengths(r.joints);
      for (const [b, key] of [["leftThigh", "thigh"], ["rightThigh", "thigh"], ["leftShank", "shank"], ["rightShank", "shank"], ["leftFoot", "foot"], ["rightFoot", "foot"]]) if (L[b] != null) assert.ok(Math.abs(L[b] - sk.L[key]) < 1e-9, `${id} f${k} ${mode} ${b}: ${L[b]} vs ${sk.L[key]}`); }); }
});
