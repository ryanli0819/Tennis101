// Split-step first-step bonus (HQ-20261207-002.GP.2). node --test tests/split-step.test.mjs
// Real skills.js, split-step.js, bodyStats, withPower and moveBody in a vm (tests/split-step-rig.mjs). No browser.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { makeRig, sprint, ROOT, html } from "./split-step-rig.mjs";

const rig = makeRig(), SS = rig.ctx.SplitStep, apply = rig.ctx.applySkills, get = rig.ctx.getSkills;
const SINNER = { heightM: 1.91, weightKg: 77 }, ALCARAZ = { heightM: 1.83, weightKg: 74 }, MEDVEDEV = { heightM: 1.98, weightKg: 82 };
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);
const bound = (P, id, seatState = SS.makeState()) => {
  const sk = get(id), B = rig.withPower(apply(rig.bodyStats(P), sk));
  return { st: SS.bind(seatState, B.accel, sk.agility), B, sk };
};

test("the step is read from applySkills: one Agility point = 2.5% of the body's accel", () => {
  near(SS.STEP, 0.025);
  const body = { top: 1, accel: 10, brake: 1, drain: 1 };
  near(apply(body, { agility: 11 }).accel - apply(body, { agility: 10 }).accel, 10 * SS.STEP);
});

test("+5 equals exactly 5 x the per-point step, for every rating incl. Alcaraz 19 (unclipped, 24 effective)", () => {
  for (const [P, id] of [[SINNER, "sinner"], [ALCARAZ, "alcaraz"], [MEDVEDEV, "medvedev"]]) {
    const { st, B, sk } = bound(P, id);
    const body = rig.bodyStats(P);
    const got = SS.land(st, 10, 10, 1, B.splitGood) === SS.ON_TIME && SS.push(st, 10, B.accel) - B.accel;
    const perPoint = apply(body, { agility: 11 }).accel - apply(body, { agility: 10 }).accel;
    near(got, 5 * perPoint);
    near(B.accel + got, apply(body, { agility: sk.agility + 5 }).accel);   // the same accel applySkills gives for agility+5, no clamp
  }
  const sk = get("alcaraz"); assert.equal(sk.agility, 19);                 // 19 + 5 = 24 effective, on purpose
});

test("cap rule: the stored rating and the 20 cap are untouched; the bonus is not clipped", () => {
  const { st, B, sk } = bound(ALCARAZ, "alcaraz");
  const before = JSON.stringify(get("alcaraz"));
  SS.land(st, 5, 5, 1, B.splitGood); SS.push(st, 5, B.accel);
  assert.equal(JSON.stringify(get("alcaraz")), before);
  assert.equal(sk.agility, 19);
  const clipped = apply(rig.bodyStats(ALCARAZ), { agility: 20 }).accel;
  const sSt = bound(ALCARAZ, "alcaraz").st; SS.land(sSt, 5, 5, 1, B.splitGood);
  assert.ok(SS.push(sSt, 5, B.accel) > clipped + 1, "unclipped bonus is bigger than a clip at 20 would give");
});

test("only the first push-off is boosted, for PUSH seconds, then it is consumed", () => {
  const { st, B } = bound(SINNER, "sinner");
  assert.equal(SS.push(st, 0, B.accel), B.accel, "no landing yet: no bonus");
  assert.equal(SS.land(st, 1, 1.02, 7, B.splitGood), SS.ON_TIME);
  const boosted = SS.push(st, 1.05, B.accel);
  assert.ok(boosted > B.accel);
  assert.equal(SS.push(st, 1.05 + SS.PUSH - 0.001, B.accel), boosted, "still the first push-off");
  assert.equal(SS.push(st, 1.05 + SS.PUSH, B.accel), B.accel, "consumed");
  assert.equal(SS.push(st, 1.5, B.accel), B.accel, "a later push-off gets nothing");
});

test("window expiry: a push that starts later than WINDOW after landing gets nothing", () => {
  const { st, B } = bound(SINNER, "sinner");
  SS.land(st, 2, 2, 1, B.splitGood);
  assert.equal(SS.push(st, 2 + SS.WINDOW + 0.001, B.accel), B.accel);
  assert.equal(SS.push(st, 2 + SS.WINDOW + 0.01, B.accel), B.accel, "and it is gone, not delayed");
  SS.land(st, 3, 3, 2, B.splitGood);
  assert.ok(SS.push(st, 3 + SS.WINDOW, B.accel) > B.accel, "exactly at the window edge still counts");
});

test("mistime cost: EARLY and LATE hops cost exactly -5 points on the first push-off", () => {
  const { st, B } = bound(SINNER, "sinner");
  const body = rig.bodyStats(SINNER), perPoint = apply(body, { agility: 11 }).accel - apply(body, { agility: 10 }).accel;
  assert.equal(SS.land(st, 1, 1.28, 1, B.splitGood), SS.EARLY);
  near(SS.push(st, 1, B.accel) - B.accel, -5 * perPoint);
  assert.equal(SS.land(st, 2, 1.72, 2, B.splitGood), SS.LATE);
  near(SS.push(st, 2, B.accel) - B.accel, -5 * perPoint);
  assert.ok(B.accel - 5 * perPoint > 0, "never a negative accel");
  assert.equal(SS.land(st, 3, 3.5, 3, B.splitGood), SS.NONE, "more than 0.3 s from the contact: unrelated, no effect");
  assert.equal(SS.push(st, 3, B.accel), B.accel);
});

test("the GOOD window edge: inside = bonus, outside = cost", () => {
  const { st, B } = bound(SINNER, "sinner");
  assert.equal(SS.land(st, 10 + B.splitGood - 1e-6, 10, 1, B.splitGood), SS.ON_TIME);
  assert.equal(SS.land(st, 20 + B.splitGood + 1e-6, 20, 2, B.splitGood), SS.LATE);
});

test("split-spam: one graded split per opponent contact", () => {
  const { st, B } = bound(SINNER, "sinner");
  assert.equal(SS.land(st, 1, 1.0, 5, B.splitGood), SS.ON_TIME);
  SS.push(st, 1, B.accel); SS.push(st, 1.4, B.accel);                       // used up
  assert.equal(SS.land(st, 1.5, 1.0, 5, B.splitGood), SS.NONE, "second hop for the same contact: nothing");
  assert.equal(SS.push(st, 1.5, B.accel), B.accel);
  assert.equal(SS.land(st, 3, 3, 6, B.splitGood), SS.ON_TIME, "a new opponent contact can earn it again");
});

test("two seats are independent (PLAYERS[0] and [1] each have their own state and agility)", () => {
  const a = bound(SINNER, "sinner", SS.makeState()), b = bound(ALCARAZ, "alcaraz", SS.makeState());
  assert.notEqual(a.st, b.st);
  SS.land(a.st, 1, 1, 1, a.B.splitGood);                                    // only seat 0 split
  assert.equal(SS.push(b.st, 1, b.B.accel), b.B.accel);
  assert.ok(SS.push(a.st, 1, a.B.accel) > a.B.accel);
  assert.equal(SS.push(b.st, 1, b.B.accel), b.B.accel);
  assert.notEqual(a.st.delta, b.st.delta, "each seat's +5 is 5 steps of its own body");
  SS.land(b.st, 2, 2.3, 9, b.B.splitGood);                                  // seat 1 mistimes: seat 0 unaffected
  assert.equal(SS.push(a.st, 2, a.B.accel), a.B.accel);
  assert.ok(SS.push(b.st, 2, b.B.accel) < b.B.accel);
});

test("allocation: same state object, only primitives returned, same keys, nothing created per call", () => {
  const { st, B } = bound(SINNER, "sinner");
  const keys = Object.keys(st).join();
  for (let n = 0; n < 2000; n++) {
    const r = SS.land(st, n, n + 0.01, n, B.splitGood), a = SS.push(st, n, B.accel);
    assert.equal(typeof r, "number"); assert.equal(typeof a, "number");
    assert.equal(Object.keys(st).join(), keys);
  }
  const src = readFileSync(ROOT + "src/skills/split-step.js", "utf8");
  const calls = src.slice(src.indexOf("function land"), src.indexOf("const SplitStep"));
  assert.doesNotMatch(calls.replace(/need\([^;]*;/g, ""), /=>|\bfunction\b(?!\s+(land|push))|\bnew\b|\[|\{\s*\w+\s*:/, "no closures, arrays or object literals in land/push");
  if (global.gc) { global.gc(); const h = process.memoryUsage().heapUsed; for (let n = 0; n < 2e5; n++) { SS.land(st, n, n, n, B.splitGood); SS.push(st, n, B.accel); } global.gc(); assert.ok(process.memoryUsage().heapUsed - h < 1e6); }
});

test("deterministic: same inputs, same outputs; no clock or random inside", () => {
  const run = () => { const { st, B } = bound(SINNER, "sinner"); const o = [];
    for (let n = 0; n < 50; n++) o.push(SS.land(st, n * 0.5, n * 0.5 + (n % 7) * 0.05, n >> 1, B.splitGood), SS.push(st, n * 0.5 + 0.1, B.accel));
    return JSON.stringify(o); };
  assert.equal(run(), run());
  const src = readFileSync(ROOT + "src/skills/split-step.js", "utf8").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(src, /Date\.now|Math\.random|performance\.now|new Date/);
});

test("no fallbacks: bad input throws", () => {
  const { st, B } = bound(SINNER, "sinner");
  assert.throws(() => SS.land(SS.makeState(), 1, 1, 1, 0.2), /not bound/);
  assert.throws(() => SS.land(st, NaN, 1, 1, 0.2), /bad time/);
  assert.throws(() => SS.land(st, 1, undefined, 1, 0.2), /bad time/);
  assert.throws(() => SS.land(st, 1, 1, 1.5, 0.2), /contactId/);
  assert.throws(() => SS.land(st, 1, 1, 1, 0.5), /bad time or window/);
  assert.throws(() => SS.push(st, undefined, B.accel), /bad time/);
  assert.throws(() => SS.push(st, 1, "21"), /bad time or accel/);
  assert.throws(() => SS.bind(SS.makeState(), 0, 10), /bad accel/);
  assert.throws(() => SS.bind(SS.makeState(), 20, 21), /bad agility/);
  assert.throws(() => SS.bind(SS.makeState(), 20, undefined), /bad agility/);
  assert.throws(() => SS.init(() => ({ accel: 1 })), /no positive agility step/);
  assert.throws(() => SS.init(), /needs applySkills/);
  SS.init(apply);                                                            // restore
  near(SS.STEP, 0.025);
});

test("page: split-step.js loads after skills.js (it throws if applySkills is missing)", () => {
  const a = html.indexOf("src/skills/skills.js"), b = html.indexOf("src/skills/split-step.js");
  assert.ok(a > 0 && b > a);
  assert.throws(() => vm.runInNewContext(readFileSync(ROOT + "src/skills/split-step.js", "utf8"), { window: {} }), /needs applySkills/);
  const req = createRequire(import.meta.url)(ROOT + "src/skills/split-step.js");   // module use: the same object
  assert.equal(typeof req.land, "function");
});

test("through the real moveBody (patched at one expression): split push is quicker, mistime is slower, second push is normal, seats independent", () => {
  const sk = get("sinner");
  const n = sprint(rig, 0, SINNER, sk, "normal"), s = sprint(rig, 0, SINNER, sk, "split"), m = sprint(rig, 0, SINNER, sk, "mistime");
  assert.ok(s.t1m < n.t1m && n.t1m < m.t1m, `${s.t1m} < ${n.t1m} < ${m.t1m}`);
  assert.ok(s.v025 > n.v025 && n.v025 > m.v025);
  assert.equal(s.top, n.top); near(s.vmax, n.vmax, 0.01);                    // top speed untouched
  const n2 = sprint(rig, 1, SINNER, sk, "normal"); assert.equal(n2.t1m, n.t1m);   // seat 1 the same body, same result
  // second push-off after the boost ran out: stop, wait, push again: normal accel
  const p = rig.pos[0]; Object.assign(p, { vx: 0, vy: 0, y: -15.9, stam: 100 });
  rig.setClock(500); rig.ctx.SplitStep.land(rig.SS[0], 500, 500, 99, rig.BODY[0].splitGood);
  const v = []; for (let k = 0; k < 700; k++) { rig.setClock(500 + k / 1000); rig.moveBody(0, 0, 1, 0.001); v.push(Math.abs(p.vy)); }   // 0.7 s: past the PUSH window
  Object.assign(p, { vx: 0, vy: 0, y: -15.9, stam: 100 }); rig.setClock(600);
  const w = []; for (let k = 0; k < 250; k++) { rig.setClock(600 + k / 1000); rig.moveBody(0, 0, 1, 0.001); w.push(Math.abs(p.vy)); }
  assert.ok(v[249] > w[249], "boosted first push beats a plain push from rest (speed after 0.25 s)");
  // 0.7 s later the first push-off is long consumed: plain accel again
  assert.equal(SS.push(rig.SS[0], 500.7, rig.BODY[0].accel), rig.BODY[0].accel);
});
