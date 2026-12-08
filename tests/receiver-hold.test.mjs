// Receiver reaction hold (HQ-20261207-002.GP.3): src/serve/control/receiver-hold.js. Pure logic, no build step.
// The hold length is a parameter; tests use RECEIVER_REACT_S = 0.18, mirroring the constant the doc's integration diff
// puts in index.html (GP manager ruling, Dec 8, 12:07 AM ET).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
import v8 from "node:v8";
import vm from "node:vm";

const RH = createRequire(import.meta.url)("../src/serve/control/receiver-hold.js");
const SRC = readFileSync(new URL("../src/serve/control/receiver-hold.js", import.meta.url), "utf8");
const DOC = readFileSync(new URL("../docs/controls/receiver-reaction-hold.md", import.meta.url), "utf8");
const RECEIVER_REACT_S = 0.18;   // mirrors the doc's integration diff (SOURCED: Navia 2021 177 ms, Mecheri 2019 187 ms racket)
const H = RECEIVER_REACT_S;

test("hold blocks the receiver from contact until contact + hold, then releases", () => {
  const s = RH.create(); RH.arm(s, 1, 2.0, H);
  for (const t of [2.0, 2.1, 2.0 + H - 1e-9]) assert.equal(RH.mayMove(s, 1, t), false, "t=" + t);
  for (const t of [2.0 + H, 2.5, 99]) assert.equal(RH.mayMove(s, 1, t), true, "t=" + t);
});

test("only the receiving seat is held; the server moves freely", () => {
  const s = RH.create(); RH.arm(s, 1, 0, H);
  assert.equal(RH.mayMove(s, 0, 0.1), true);
  assert.equal(RH.mayMove(s, 1, 0.1), false);
});

test("seat 0 and seat 1 as receiver behave identically (seat-agnostic)", () => {
  for (const recv of [0, 1]) {
    const s = RH.create(); RH.arm(s, recv, 1.0, H);
    assert.equal(RH.mayMove(s, recv, 1.1), false);
    assert.equal(RH.mayMove(s, 1 - recv, 1.1), true);
    assert.equal(RH.mayMove(s, recv, 1.0 + H), true);
  }
});

test("before any serve contact (unarmed / cleared) nobody is held", () => {
  const s = RH.create();
  assert.equal(RH.mayMove(s, 0, 0), true); assert.equal(RH.mayMove(s, 1, 0), true);
  RH.arm(s, 0, 5, H); RH.clear(s);
  assert.equal(RH.mayMove(s, 0, 0), true, "clear() drops an old hold when the rally clock restarts at 0");
});

test("re-arming: a 2nd serve or a serve after a let starts a fresh hold (clock restarts at 0 in startRally)", () => {
  const s = RH.create();
  RH.arm(s, 1, 3.4, H);                  // 1st serve contact at rally clock 3.4
  RH.clear(s);                           // fault / let: startRally sets clock = 0 and clears
  assert.equal(RH.mayMove(s, 1, 0.5), true, "no stale hold during the next routine");
  RH.arm(s, 1, 2.9, H);                  // 2nd serve contact
  assert.equal(RH.mayMove(s, 1, 3.0), false);
  assert.equal(RH.mayMove(s, 1, 2.9 + H), true);
  RH.arm(s, 0, 1.0, H);                  // next point, the other seat receives
  assert.equal(RH.mayMove(s, 1, 1.1), true); assert.equal(RH.mayMove(s, 0, 1.1), false);
});

test("online: the receiver's device arms at the lag-corrected contact (clock - lead) and is held for the rest", () => {
  const s = RH.create(), clock = 4.0, lead = 0.08;   // netHit: the shot left his racket one-way delay ago
  RH.arm(s, 0, clock - lead, H);
  assert.equal(RH.mayMove(s, 0, clock), false);
  assert.equal(RH.mayMove(s, 0, clock - lead + H), true);
});

test("human (keys) and AI paths gate through the same check and are blocked the same way", () => {
  // the proposed integration: both inputs are multiplied by the same mayMove() before moveBody
  const s = RH.create(), gate = (seat, ix, iy, t) => { const k = RH.mayMove(s, seat, t) ? 1 : 0; return [ix * k, iy * k]; };
  for (const recv of [0, 1]) {
    RH.arm(s, recv, 0, H);
    const human = gate(recv, 1, 0, 0.1), aiIn = gate(recv, 0.6, -0.8, 0.1);
    assert.deepEqual([Math.abs(human[0]), Math.abs(human[1]), Math.abs(aiIn[0]), Math.abs(aiIn[1])], [0, 0, 0, 0]);
    assert.deepEqual(gate(recv, 1, 0, H), [1, 0]); assert.deepEqual(gate(recv, 0.6, -0.8, H), [0.6, -0.8]);
  }
});

test("no default and no fallback: a missing or bad hold, seat or contact time throws", () => {
  const s = RH.create();
  assert.throws(() => RH.arm(s, 1, 0), RangeError);
  assert.throws(() => RH.arm(s, 1, 0, -0.1), RangeError);
  assert.throws(() => RH.arm(s, 1, 0, NaN), RangeError);
  assert.throws(() => RH.arm(s, 2, 0, H), RangeError);
  assert.throws(() => RH.arm(s, 1, undefined, H), RangeError);
  assert.equal(s.armed, false, "a rejected arm leaves the state untouched");
});

test("structural: per-frame functions create no objects, arrays, closures or spreads; no seat-0 assumption", () => {
  const body = name => { const m = SRC.match(new RegExp("function " + name + "\\([^)]*\\) \\{([\\s\\S]*?)\\n  \\}|function " + name + "\\([^)]*\\) \\{(.*)\\}")); assert.ok(m, name); return m[1] || m[2]; };
  for (const name of ["mayMove", "clear", "earliest"]) {
    const b = body(name);
    assert.doesNotMatch(b, /\{|\[|=>|\bnew\b|\.\.\.|function/, name + " allocates");
  }
  const a = body("arm").replace(/throw new RangeError\([^;]*\);/g, "");   // errors only on a bad call, never per frame
  assert.doesNotMatch(a, /\{ *\w+:|\[|=>|\bnew\b|\.\.\./, "arm allocates");
  assert.doesNotMatch(SRC.replace(/\/\*[\s\S]*?\*\//g, ""), /seat *=== *0|recv *=== *0|server *=== *0/);
});

test("runtime: 1e6 mayMove calls and 1e5 arm/clear cycles do not grow the heap", () => {
  v8.setFlagsFromString("--expose-gc"); const gc = vm.runInNewContext("gc");
  const s = RH.create(); let n = 0;
  const run = () => { for (let k = 0; k < 1e5; k++) { RH.arm(s, k & 1, k * 1e-3, H); RH.clear(s); } for (let k = 0; k < 1e6; k++) if (RH.mayMove(s, k & 1, k * 1e-6)) n++; };
  for (let k = 0; k < 1e5; k++) RH.earliest(s, k & 1, k * 1e-3);
  run(); gc(); const h0 = process.memoryUsage().heapUsed;
  run(); run(); gc(); const h1 = process.memoryUsage().heapUsed;
  assert.ok(n > 0);
  assert.ok(h1 - h0 < 64 * 1024, `heap grew ${h1 - h0} bytes`);
});

test("doc integration diff sets exactly one constant RECEIVER_REACT_S = 0.18, and RECEIVER_HOLD_S is gone everywhere", () => {
  assert.equal((DOC.match(/RECEIVER_REACT_S = 0\.18\b/g) || []).length, 1);
  assert.doesNotMatch(DOC + SRC, /RECEIVER_HOLD_S/);
  const MOD = readFileSync(new URL("../src/serve/control/receiver-hold.js", import.meta.url), "utf8");
  assert.doesNotMatch(MOD, /0\.18/, "module has no built-in hold value");
});

test("earliest(): AI serve read is pushed to the end of the hold; later reads and the other seat are unchanged", () => {
  const s = RH.create();
  for (const recv of [0, 1]) {
    RH.arm(s, recv, 3.4, H);                       // serve contact at rally clock 3.4
    // existing serve read: clock + max(0.03, read - reactionCut), at most +0.12 s (code 3175-3176); here 3.4 + 0.05
    assert.equal(RH.earliest(s, recv, 3.45), 3.4 + H);
    assert.equal(RH.earliest(s, recv, 3.4 + H + 0.02), 3.4 + H + 0.02);
    assert.equal(RH.earliest(s, 1 - recv, 3.45), 3.45);
  }
  RH.clear(s);
  assert.equal(RH.earliest(s, 1, 3.45), 3.45, "unarmed: unchanged");
});

test("boundary: held while t < contact + 0.18, released at t = contact + 0.18 exactly", () => {
  const s = RH.create(); RH.arm(s, 1, 2, H);
  assert.equal(RH.mayMove(s, 1, 2 + 0.1799), false);
  assert.equal(RH.mayMove(s, 1, 2 + 0.18), true);
});
