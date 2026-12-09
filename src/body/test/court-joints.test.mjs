// HQ-20261207-001.PM.17a r1/r2 — CaptureCourt.courtJoints rejects non-finite numbers and (r2) a missing or empty player id, tags nothing when it throws, and allocates nothing per call.
// Run: node --test src/body/test/court-joints.test.mjs
// The allocation check follows src/body/test/capture-court.test.mjs (d): a child node with --single-threaded --min/--max-semi-space-size=1 --expose-gc, GC 'gc' PerformanceObserver entries,
// best of 5 windows, a positive control that allocates, checksums kept in a Float64Array.
import { test as nodeTest } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { PerformanceObserver } from "node:perf_hooks";
import v8 from "node:v8";
import vm from "node:vm";
const CHILD = !!process.env.CJ_ALLOC_CHILD, test = CHILD ? () => {} : nodeTest;
const require = createRequire(import.meta.url);
const CC = require("../capture-court.js");
const sample = () => Float64Array.from({ length: CC.LEN }, (_, i) => Math.sin(i * 0.37) * 3 + (i % 3) * 0.5);   // finite court numbers, every joint different

test("non-finite numbers (NaN, +Infinity, -Infinity) in any of the 78 slots throw NON_FINITE with the player id, the frame index and the joint + axis; W is not tagged and not written", () => {
  for (const bad of [NaN, Infinity, -Infinity]) for (let i = 0; i < CC.LEN; i++) {
    const court = sample(); court[i] = bad; const W = {}, joint = CC.JOINT_NAMES[Math.floor(i / 3)], axis = "xyz"[i % 3];
    assert.throws(() => CC.courtJoints(court, W, 333, "shelton"), e => e instanceof CC.CaptureCourtError && e.code === "NON_FINITE" && e.message.includes("player shelton") && e.message.includes("frame 333") && e.message.includes("joint " + joint + " " + axis) && e.message.includes(String(bad)), `${bad} at ${joint} ${axis}`);
    assert.equal(CC.isCourtJoints(W), false, "a W that was rejected is not helper space (" + joint + " " + axis + ")");
    assert.deepEqual(W, {}, "nothing was written into W"); }
  // the named case: NaN in nose.y
  const court = sample(), W = {}; court[CC.INDEX.nose * 3 + 1] = NaN;
  assert.throws(() => CC.courtJoints(court, W, 7, "alcaraz"), e => e.code === "NON_FINITE" && /player alcaraz, frame 7, joint nose y/.test(e.message));
  assert.equal(CC.isCourtJoints(W), false);
  // no id given: the message says so (the id is a label, not a switch)
  assert.throws(() => CC.courtJoints(Float64Array.from(sample(), (x, i) => i === 5 ? NaN : x), {}, 2), e => e.code === "BAD_ID", "r2: a missing id is BAD_ID, even with a bad number in the frame");
});

test("a rejected fill leaves a reused W exactly as it was: the same joint objects, the same numbers, still tagged with its earlier frame; a good fill after it works", () => {
  const good = sample(), W = CC.courtJoints(good, {}, 10, "nadal"), objs = CC.JOINT_NAMES.map(n => W[n]), snap = JSON.stringify(W);
  const bad = sample(); bad[40] = NaN;
  assert.throws(() => CC.courtJoints(bad, W, 11, "nadal"), e => e.code === "NON_FINITE" && /frame 11/.test(e.message));
  assert.equal(JSON.stringify(W), snap, "no number was overwritten"); assert.equal(CC.frameOf(W), 10, "the frame index is still the earlier good one");
  CC.JOINT_NAMES.forEach((n, j) => assert.equal(W[n], objs[j], n));
  const ok = sample().map(x => x + 1); CC.courtJoints(ok, W, 12, "nadal"); assert.equal(CC.frameOf(W), 12); assert.equal(W.nose.x, ok[0]);
  // the other argument checks are unchanged
  assert.throws(() => CC.courtJoints(good, {}, -1, "x"), e => e.code === "BAD_FRAME_INDEX"); assert.throws(() => CC.courtJoints(good.subarray(0, 77), {}, 0, "x"), e => e.code === "BAD_LENGTH");
});

test("r2: the player id is REQUIRED: courtJoints(court, W, frameIndex, id) throws BAD_ID when id is missing, '', null, a number, an object, an array, a boolean or a symbol, BEFORE anything is written or tagged", () => {
  const good = sample();
  for (const id of [undefined, "", null, 0, 7, NaN, {}, [], true, false, Symbol("x")]) { const W = {};
    assert.throws(() => CC.courtJoints(good, W, 5, id), e => e instanceof CC.CaptureCourtError && e.code === "BAD_ID" && /frame 5/.test(e.message), "bad id: " + String(typeof id === "symbol" ? "symbol" : JSON.stringify(id)));
    assert.equal(CC.isCourtJoints(W), false, "a W rejected for its id is not helper space"); assert.deepEqual(W, {}, "nothing was written"); }
  // a reused W keeps its numbers, objects and earlier frame index after a rejected fill; a 3-argument call (the r1 form) throws too
  const W = CC.courtJoints(good, {}, 10, "nadal"), objs = CC.JOINT_NAMES.map(n => W[n]), snap = JSON.stringify(W);
  for (const id of [undefined, "", 3]) assert.throws(() => CC.courtJoints(good.map(x => x + 1), W, 11, id), e => e.code === "BAD_ID");
  assert.equal(JSON.stringify(W), snap); assert.equal(CC.frameOf(W), 10); CC.JOINT_NAMES.forEach((n, j) => assert.equal(W[n], objs[j], n));
  // order: a bad frame index is reported first; a bad id is reported before a bad number in the frame
  const bad = sample(); bad[0] = NaN;
  assert.throws(() => CC.courtJoints(bad, {}, 5), e => e.code === "BAD_ID", "BAD_ID is checked before the finite check");
  assert.throws(() => CC.courtJoints(good, {}, -1), e => e.code === "BAD_FRAME_INDEX");
  { const G = CC.courtJoints(good, {}, 1, "shelton"); assert.equal(CC.isCourtJoints(G), true); assert.equal(CC.frameOf(G), 1); }
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// NO ALLOCATION PER CALL on the accepted path (the finite check included): 300k courtJoints calls on one reused W, no GC event; the positive control (one array per call) sees GC.
const ACC = new Float64Array(1);
const gcEvents = async fn => { let n = 0; const ob = new PerformanceObserver(l => { n += l.getEntries().length; }); ob.observe({ entryTypes: ["gc"] }); fn(); await new Promise(r => setTimeout(r, 60)); n += ob.takeRecords().length; ob.disconnect(); return n; };
async function allocChild() {
  const courts = [sample(), sample().map(x => x * 1.1), sample().map(x => x - 0.2), sample().map(x => -x)].map(a => Float64Array.from(a)), W = CC.courtJoints(courts[0], {}, 0, "shelton");   // W built once: its 26 joint objects exist
  const run = n => { for (let i = 0; i < n; i++) { CC.courtJoints(courts[i & 3], W, i & 1023, "shelton"); ACC[0] += W.nose.x + W.rightToe.z; } return ACC[0]; };
  run(60000);   // warm
  const settle = async () => { v8.setFlagsFromString("--expose-gc"); const gc = vm.runInNewContext("gc"); gc(); gc(); await new Promise(r => setTimeout(r, 150)); };
  let events = Infinity; for (let k = 0; k < 5 && events > 0; k++) { await settle(); events = Math.min(events, await gcEvents(() => run(300000))); }
  const KEEP = new Array(1024), allocating = i => { KEEP[i & 1023] = new Float64Array(CC.LEN); return CC.courtJoints(courts[i & 3], W, i & 1023, "shelton"); };
  await settle();
  const control = await gcEvents(() => { for (let i = 0; i < 75000; i++) { allocating(i); ACC[0] += W.nose.x; } return ACC[0]; });
  return { events, control, calls: 300000, checksum: ACC[0] !== 0 };
}
if (CHILD) { const r = await allocChild(); console.log("CJ_ALLOC_RESULT " + JSON.stringify(r)); process.exit(0); }
test("no allocation per courtJoints call (finite check included): 300k calls on a reused W, no GC event in a 1 MiB semi-space single-threaded child; the positive control (one allocation per call) sees GC", () => {
  const r = spawnSync(process.execPath, ["--single-threaded", "--min-semi-space-size=1", "--max-semi-space-size=1", "--expose-gc", fileURLToPath(import.meta.url)],
    { env: { ...process.env, CJ_ALLOC_CHILD: "1", NODE_OPTIONS: "" }, encoding: "utf8", timeout: 240000 });
  const m = /CJ_ALLOC_RESULT (.*)/.exec(r.stdout || ""); assert.ok(m, "allocation child failed: " + (r.stderr || "").slice(-600) + " " + (r.stdout || "").slice(-300));
  const res = JSON.parse(m[1]);
  assert.ok(res.checksum, "the loop really ran");
  assert.ok(res.control >= 8, "positive control: 75k allocating calls saw " + res.control + " GC events (need >= 8)");
  assert.equal(res.events, 0, "GC events during 300k courtJoints calls");
});
