// HQ-20261129-003.GP.1: shot-route pick state + the STUB routesFor/shotToTarget contract. Run: node --test src/controls/
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
const { create, defaultRoute } = req("./route-pick.js");
const SR = req("../ball/routes.js");

const R4 = [{ id: "left-deep", dir: "left", risk: 1 }, { id: "left-short", dir: "left", risk: 2 }, { id: "center-deep", dir: "center", risk: 0 }, { id: "right-deep", dir: "right", risk: 1 }];
test("default = center; else lowest risk, then list order", () => {
  assert.equal(defaultRoute(R4).id, "center-deep");
  assert.equal(defaultRoute([{ id: "a", dir: "left", risk: 1 }, { id: "b", dir: "right", risk: 1 }]).id, "a");
  assert.equal(defaultRoute([{ id: "a", dir: "left", risk: 2 }, { id: "b", dir: "right", risk: 1 }]).id, "b");
  assert.equal(defaultRoute([{ id: "c1", dir: "center", risk: 1 }, { id: "c2", dir: "center", risk: 0 }]).id, "c2");
});
test("closed window ignores everything (late pick)", () => {
  const p = create();
  assert.equal(p.choose("left"), false); assert.equal(p.resolve(), null);
  p.open(R4); p.close(); assert.equal(p.choose("left"), false); assert.equal(p.isOpen(), false);
});
test("pick, last one wins, same dir cycles deep → short → deep, missing dir is a no-op, clear = default", () => {
  const p = create(); p.open(R4);
  assert.equal(p.resolve().id, "center-deep");
  p.choose("right"); assert.equal(p.resolve().id, "right-deep");
  p.choose("left"); assert.equal(p.resolve().id, "left-deep");
  p.choose("left"); assert.equal(p.resolve().id, "left-short");
  p.choose("left"); assert.equal(p.resolve().id, "left-deep");
  p.open([R4[0], R4[2]]); p.choose("center"); assert.equal(p.choose("right"), false); assert.equal(p.resolve().id, "center-deep");
  p.choose("left"); p.clear(); assert.equal(p.resolve().id, "center-deep");
  assert.equal(p.choose("up"), false);
});
test("recompute keeps the pick by id, else the same dir's first route, else default", () => {
  const p = create(); p.open(R4);
  p.choose("left"); p.choose("left"); assert.equal(p.resolve().id, "left-short");
  p.update(R4.slice()); assert.equal(p.resolve().id, "left-short", "kept by id");
  p.update([R4[0], R4[2], R4[3]]); assert.equal(p.resolve().id, "left-deep", "same dir, deep first");
  p.update([R4[2], R4[3]]); assert.equal(p.resolve().id, "center-deep", "dir gone → default");
  assert.equal(p.state().selId, null);
});
// Against the Ball Physicist's real routesFor (src/ball/routes.js, 9334242): the pick rules hold on every set it returns.
const env = (P = SR.jointHeights("sinner", 1.91)) => ({ F: 1, reach: 0.44 * 1.91 + 0.69, kneeH: P.kneeH, shoulderH: P.shoulderH, camSign: 1 });
const ctx = o => ({ hitter: 0, side: "fh", contactH: 1.1, contactOffset: 0.166, balance: 1, handed: "R", skill: 17, from: { x: 1, y: -11 }, contactLat: 0.355, inDir: { x: 0, y: -1 }, slice: false, ...o });
function* grid() {
  for (const side of ["fh", "bh"]) for (const handed of ["R", "L"]) for (const skill of [1, 10, 11, 12, 17, 20]) for (const balance of [0, 1])
    for (const slice of [false, true]) for (const contactH of [0.4, 1.1, 1.7]) for (const contactOffset of [-0.6, 0.166, 0.8]) for (const fx of [-3, 0, 3])
      yield ctx({ side, handed, skill, balance, slice, contactH, contactOffset, from: { x: fx, y: -11 } });
}
test("Ball's routesFor: our default equals Ball's defaultRoute on every set; every dir in a set is pickable", () => {
  let n = 0;
  for (const c of grid()) {
    const R = SR.routesFor(c, env()); n++;
    assert.equal(defaultRoute(R).id, SR.defaultRoute(R).id);
    const p = create(); p.open(R);
    for (const d of new Set(R.map(r => r.dir))) { p.clear(); assert.equal(p.choose(d), true); assert.equal(p.resolve().dir, d); }
    assert.equal(p.choose("nope"), false);
  }
  assert.ok(n > 1000, `grid ${n}`);
});
test("Ball's routesFor: cycling inside a shared dir visits every route of that dir, deep before short", () => {
  let shared = 0;
  for (const c of grid()) {
    const R = SR.routesFor(c, env());
    for (const d of ["left", "center", "right"]) {
      const same = R.filter(r => r.dir === d); if (same.length < 2) continue;
      shared++; const p = create(); p.open(R); const seen = [];
      for (let k = 0; k < same.length; k++) { p.choose(d); seen.push(p.resolve().id); }
      assert.deepEqual(seen, same.map(r => r.id)); assert.ok(!seen[0].endsWith("short"));
    }
  }
  assert.ok(shared > 0, "some sets share a dir");
});
