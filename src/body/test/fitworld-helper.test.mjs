// HQ-20261207-001.PM.17a — fitWorld on HELPER-SPACE W (Kyle's ruling A, skeleton.js half). Run: node --test src/body/test/fitworld-helper.test.mjs
// fitWorld takes only joints written by CaptureCourt (packFrame with the clip's real frame index, toCourt, courtJoints): the ONE flip is the helper's,
// fitWorld never calls flipAt, and the solve's hand is HANDEDNESS.lefty(id), not the clip's tag. Lefties come ONLY from HANDEDNESS.lefty.
// The game's flipAt is emulated as index.html's (mo.flip) PLUS the double-flip guard (CaptureCourt.guardFlip on mo.world, which is W in stepMotion),
// so anything that calls flipAt on a helper-space draw throws DOUBLE_FLIP with the id and the frame.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const require = createRequire(import.meta.url);
const SK = require("../skeleton.js"), GP = require("../gallery-pose.js"), GS = require("../gallery-skeletons.js"), CC = require("../capture-court.js"), HAND = require("../../players/handedness.js");
GP.registerSkeletons(GS.source, GS.entries);
const win = (() => { const c = { window: { ROSTER: [] } }; c.window.window = c.window; vm.createContext(c);
  for (const f of ["sinner-serve.js", "roster-serves.js", "alcaraz-poetry.js"]) vm.runInContext(readFileSync(new URL("../../serve/motion/" + f, import.meta.url), "utf8"), c);
  return c.window; })();
const MOT = win.SERVE_MOTIONS, HEIGHT = Object.fromEntries(win.ROSTER.map(p => [p.id, p.heightM]));   // SOURCED heights (roster-serves.js)
const LEFTIES = HAND.ids.filter(id => HAND.lefty(id)), POETRY = MOT.alcaraz.first, JN = CC.JOINT_NAMES;
const visHeight = h => 1.88 + (h - 1.88) * 2.0;   // index.html visHeight (GAME-DESIGN HEIGHT_CONTRAST 2.0): the drawn height fitWorld is given
const swap = n => n.startsWith("left") ? "right" + n.slice(4) : n.startsWith("right") ? "left" + n.slice(5) : n;
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const serveFlip = (id, m) => (m.hand === (HAND.lefty(id) ? "L" : "R")) ? 1 : -1;   // index.html serveFlip: -1 = a clip recorded with the other hand
let flipCalls = 0;
globalThis.flipAt = (i, mo, t) => { flipCalls++; CC.guardFlip(mo.world, mo.id); return mo.flip; };   // index.html flipAt + the double-flip guard
const end = side => ({ p: { x: side === "near" ? 0.37 : -0.41, y: side === "near" ? -11.885 : 11.885 }, near: side === "near" ? 1 : -1, i: side === "near" ? 0 : 1 });
// helper-space W for frame k of clip m drawn for player id at a court end (the real frame index goes to packFrame and courtJoints)
function helperW(id, side, m, k, H, W = {}) { const f = m.frames[k], cap = CC.packFrame(f.joints || f.j, H, new Float64Array(CC.LEN), k), T = CC.makeTransform(), out = new Float64Array(CC.LEN);
  CC.transformFor(T, id, side, m.hand, end(side).p.x, end(side).p.y, 1); CC.toCourt(cap, T, out); return { W: CC.courtJoints(out, W, k), court: out, cap }; }
const objOf = flat => { const o = {}; JN.forEach((n, j) => o[n] = { x: flat[3 * j], y: flat[3 * j + 1], z: flat[3 * j + 2] }); return o; };
function fitOne(id, side, m0, k, depth, o = {}) {
  const m = Object.create(m0, { measuredDepth: { value: depth } }), H = visHeight(HEIGHT[id]), e = end(side), f = m0.frames[k];
  const { W, court } = helperW(id, side, m0, k, H), capture = objOf(court), mo = { m, t: f.t, flip: serveFlip(id, m0), world: W, id };
  const delta = SK.fitWorld(e.i, { id, side, heightM: HEIGHT[id], lefty: HAND.lefty(id) }, e.p, W, mo, { H, t: f.t, stateless: true, ...o });
  return { W, capture, delta, H, e, f };
}
// PM.12's mirrorClip frame solved on its own (hand L = the lefty's own hand) on the same bones, turned to court by the court end only
function reference(id, side, m0, k, depth) { const H = visHeight(HEIGHT[id]), sk = SK.scaledSkeleton(SK.fitSkeletonOf(id), H), f = m0.frames[k], J = f.joints || f.j, loc = {}, e = end(side);
  for (const n in J) { const v = J[n]; loc[swap(n)] = [-v.x * H, v.y * H, v.z * H]; }
  const r = SK.solveFrame(loc, sk, { mode: depth ? "direction" : "image", groundY: 0, prev: null, t: f.t, hand: "L" }), out = {};
  for (const n in r.joints) { const q = r.joints[n]; out[n] = { x: e.p.x + q[0] * e.near, y: e.p.y + q[2] * e.near, z: q[1] }; }
  return out; }

test("GUARD: the lefties are Shelton, Tien and Nadal (HANDEDNESS.lefty only); the poetry serve is a right-hander's clip, so it is MIRRORED for each of them", () => {
  assert.deepEqual([...LEFTIES].sort(), ["nadal", "shelton", "tien"]);
  assert.equal(POETRY.hand, "R"); assert.equal(HAND.lefty("alcaraz"), false);
  for (const id of LEFTIES) assert.equal(CC.mirrorFor(id, POETRY.hand), true, id);
  for (const id of HAND.ids) for (const c of Object.keys(MOT[id])) assert.equal(serveFlip(id, MOT[id][c]), 1, id + " " + c + ": every live clip has the player's own hand (mo.flip = +1)");
});

test("helper-space only: fitWorld THROWS NOT_HELPER_SPACE (with the id) for the game's poseToWorld-style W, for every pro; courtJoints tags W and keeps the real frame index; a reused W keeps its joint objects", () => {
  for (const id of HAND.ids) { const m = MOT[id][Object.keys(MOT[id])[0]], H = visHeight(HEIGHT[id]), { court } = helperW(id, "near", m, 3, H), plain = objOf(court);
    assert.throws(() => SK.fitWorld(0, { id, side: "near", heightM: HEIGHT[id] }, end("near").p, plain, { m, t: m.frames[3].t, flip: 1, world: plain, id }, { H, stateless: true }),
      e => e.code === "NOT_HELPER_SPACE" && e.message.includes("player " + id), id); }
  const { W } = helperW("shelton", "far", POETRY, 333, 2.0), objs = JN.map(n => W[n]);
  assert.equal(CC.isCourtJoints(W), true); assert.equal(CC.frameOf(W), 333); assert.equal(CC.isCourtJoints({ ...W }), false, "a copy is not helper space");
  helperW("shelton", "far", POETRY, 334, 2.0, W); assert.equal(CC.frameOf(W), 334, "the frame index follows the latest fill");
  JN.forEach((n, j) => assert.equal(W[n], objs[j], n + ": the same object, overwritten (no per-frame allocation of joints)"));
  assert.throws(() => CC.courtJoints(new Float64Array(CC.LEN), {}), e => e.code === "BAD_FRAME_INDEX", "no frame index, no helper space");
});

test("double-flip guard: flipAt on helper-space W throws DOUBLE_FLIP with the player id and the frame; fitWorld never calls flipAt (mirrored poetry on the 3 lefties, both ends)", () => {
  const { W } = helperW("nadal", "near", POETRY, 182, 2.0);
  assert.throws(() => globalThis.flipAt(0, { world: W, flip: -1, id: "nadal" }, 0), e => e.code === "DOUBLE_FLIP" && /player nadal, frame 182/.test(e.message));
  assert.doesNotThrow(() => CC.guardFlip({ leftHip: { x: 0, y: 0, z: 0 } }, "nadal"), "the game's own (not helper) W is not guarded");
  flipCalls = 0;
  for (const id of LEFTIES) for (const side of ["near", "far"]) for (const k of [0, 182, 333, POETRY.frames.length - 1]) fitOne(id, side, POETRY, k, true);
  assert.equal(flipCalls, 0, "fitWorld called flipAt " + flipCalls + " times");
});

test("PM.11 name join on PM.12's mirrored Alcaraz f333 (Shelton, Tien, Nadal; both modes, both ends): same-name drawn vs capture <= 1e-9 m; the game's convention is 0.2092 m (knees) / 0.4903 m (wrists) apart per body height", () => {
  // the game convention (poseToWorld x flipAt = -1: x negated, the CLIP's names kept) vs the helper's capture, one body height (H = 1): the player-artist's MEASURED gaps
  const k = 333, f = POETRY.frames[k], cap = CC.packFrame(f.joints || f.j, 1, new Float64Array(CC.LEN), k), T = CC.makeTransform(), hel = new Float64Array(CC.LEN);
  CC.transformFor(T, "shelton", "near", "R", 0, 0, 1); CC.toCourt(cap, T, hel);
  const g = (A, n, neg) => ({ x: (neg ? -1 : 1) * A[3 * CC.INDEX[n]], y: A[3 * CC.INDEX[n] + (neg ? 2 : 1)], z: A[3 * CC.INDEX[n] + (neg ? 1 : 2)] });
  assert.equal(d3(g(hel, "leftKnee"), g(cap, "leftKnee", true)).toFixed(4), "0.2092"); assert.equal(d3(g(hel, "leftWrist"), g(cap, "leftWrist", true)).toFixed(4), "0.4903");
  for (const id of LEFTIES) for (const side of ["near", "far"]) for (const depth of [true, false]) {
    const { W, capture } = (() => { const H = visHeight(HEIGHT[id]), h = helperW(id, side, POETRY, k, H); return { W: h.W, capture: objOf(h.court) }; })();
    for (const n of JN) assert.ok(d3(W[n], capture[n]) <= 1e-9, `${id} ${side}: drawn W ${n} is the capture's ${n}`);
    const fit = fitOne(id, side, POETRY, k, depth), ref = reference(id, side, POETRY, k, depth);
    let worst = 0, moved = 0; for (const n in ref) { worst = Math.max(worst, d3(fit.W[n], ref[n])); moved = Math.max(moved, d3(fit.W[n], fit.capture[n])); }
    assert.ok(worst <= 1e-9, `${id} ${side} ${depth ? "direction" : "image"}: fitted same-name vs the PM.12 solve ${worst} m`);
    assert.ok(moved > 1e-3, "the fit is not a no-op (" + moved + " m)");
    assert.ok(d3(fit.W.leftKnee, ref.rightKnee) > 0.05, "the partner (other leg) is far: the join compares the same leg"); }
});

test("mirrored poetry on the 3 lefties, EVERY frame, both modes, both ends: fitWorld = PM.12's mirrored solve with the lefty's own hand (<= 1e-9 m, every solved joint)", () => {
  let worst = 0, n0 = 0;
  for (const id of LEFTIES) for (const side of ["near", "far"]) for (const depth of [true, false]) for (let k = 0; k < POETRY.frames.length; k++) {
    const fit = fitOne(id, side, POETRY, k, depth), ref = reference(id, side, POETRY, k, depth);
    for (const n in ref) { const d = d3(fit.W[n], ref[n]); if (d > worst) worst = d; assert.ok(d <= 1e-9, `${id} ${side} ${depth ? "direction" : "image"} f${k} ${n}: ${d} m`); } n0++; }
  assert.ok(n0 >= 12 * 300, "frames " + n0);
});

// MEASURED on main b573eed (the flipAt path, plain W, flipAt = mo.flip = +1) with the PM.17a parity runner: every clip of the 22 pros, both modes, both ends,
// every frame in order (stateful) and each frame alone (stateless). sum of (x + 2y + 3z) over every output joint, and the joint count. Parity run: 0 of 186,264 joints differ (bitwise) per state mode.
const BASE_STATEFUL = {"zverev":[23693.158102564,7696],"sinner":[21613.605415714,6344],"alcaraz":[107390.878051932,38688],"shelton":[21035.822537988,6656],"medvedev":[20766.545759467,6656],"cobolli":[18904.857145253,6968],"fils":[24061.085036312,9360],"tiafoe":[21185.203029057,7072],"de-minaur":[19117.896141972,6864],"jodar":[21925.436974096,7592],"djokovic":[20023.480731074,6864],"fritz":[19484.015151139,6240],"auger-aliassime":[29745.538038011,9152],"paul":[18500.556308651,6552],"lehecka":[15790.136854427,5928],"mensik":[21904.698297248,7072],"davidovich-fokina":[19504.384940485,6760],"nakashima":[20261.66565371,6656],"tien":[19247.302815328,7592],"federer":[18546.766285572,6344],"nadal":[19204.515870954,6656],"kyrgios":[21723.820368279,6552]};
const BASE_STATELESS = {"zverev":[23554.266967998,7696],"sinner":[21628.056370036,6344],"alcaraz":[107523.796916249,38688],"shelton":[21148.017677058,6656],"medvedev":[20874.036372539,6656],"cobolli":[18922.975186429,6968],"fils":[23416.588757474,9360],"tiafoe":[21202.530935017,7072],"de-minaur":[19155.051108075,6864],"jodar":[21783.757460686,7592],"djokovic":[20061.101819504,6864],"fritz":[19464.652455529,6240],"auger-aliassime":[29705.509110668,9152],"paul":[18380.755498675,6552],"lehecka":[15931.428308051,5928],"mensik":[21796.475306294,7072],"davidovich-fokina":[19468.653409098,6760],"nakashima":[20308.452544161,6656],"tien":[19269.150265555,7592],"federer":[18559.955037012,6344],"nadal":[19283.806249761,6656],"kyrgios":[21749.004991695,6552]};
test("parity with main b573eed: every live clip of the 22 pros, both modes, both ends, stateful and stateless: fitWorld output fingerprint unchanged", () => {
  for (const stateless of [false, true]) { const got = {};
    for (const id of HAND.ids) for (const name of Object.keys(MOT[id])) { const m0 = MOT[id][name];
      for (const depth of [true, false]) for (const side of ["near", "far"]) { const m = Object.create(m0, { measuredDepth: { value: depth } }), H = visHeight(HEIGHT[id]), e = end(side), mo = { m, t: 0, flip: serveFlip(id, m0), id };
        const player = { id, side, heightM: HEIGHT[id], lefty: HAND.lefty(id) }, o = got[id] || (got[id] = [0, 0]);
        m0.frames.forEach((f, k) => { mo.t = f.t; const { W } = helperW(id, side, m0, k, H); mo.world = W;
          assert.ok(SK.fitWorld(e.i, player, e.p, W, mo, { H, t: f.t, stateless }), id + " fitted");
          for (const n of JN) { o[0] += W[n].x + 2 * W[n].y + 3 * W[n].z; o[1]++; } }); } }
    const want = stateless ? BASE_STATELESS : BASE_STATEFUL;
    assert.deepEqual(Object.keys(got).sort(), Object.keys(want).sort());
    for (const id in want) { assert.equal(got[id][1], want[id][1], id + " joints"); assert.ok(Math.abs(got[id][0] - want[id][0]) <= 1e-6, `${id} ${stateless ? "stateless" : "stateful"}: ${got[id][0]} vs base ${want[id][0]}`); } }
});
