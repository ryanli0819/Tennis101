// Court-line snap rule (HQ-20261118-003 r4). line() picks its draw path from COURT geometry:
// only lines that are horizontal on the court (same court y at both ends: baselines, service lines)
// use the crisp fillRect on the 1/AS grid; every other line (sidelines, centre service line, centre
// marks) is a stroked slanted line with x snapped by q(). PR #61 picked by screen slope (|dx| >= |dy|),
// so tapered sidelines became horizontal bars through the runoff. Static: extracts the real functions
// from index.html, no build step.
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const grab = (re) => { const m = html.match(re); assert.ok(m, String(re)); return m[0]; };
const SRC = [
  grab(/const AS = [^\n]*/),
  grab(/const q = [^\n]*/),
  grab(/const COURT = [^\n]*/),
  grab(/const CAMS = \{[\s\S]*?\n\};/),
  grab(/const horizonFor = [^\n]*/),
  grab(/function proj\(x, y, z = 0\) \{[\s\S]*?\n\}/),
  grab(/const LINE_MIN = [^\n]*/),
  grab(/function line\(x1, y1, x2, y2, w = 0\.05\) \{[\s\S]*?\n\}/),
  grab(/function drawCourtLines\(\) \{[\s\S]*?\n\}/),
].join("\n").replace(/^(const|let) /gm, "var ");

// Records every draw call line() makes on a fake 2D context.
function rig(cam, PXv, W, H) {
  const calls = [];
  const b = {
    set strokeStyle(v) {}, set fillStyle(v) {}, set lineWidth(v) {},
    fillRect: (x, y, w, h) => calls.push({ kind: "fill", x, y, w, h }),
    beginPath: () => calls.push({ kind: "stroke", pts: [] }),
    moveTo: (x, y) => calls.at(-1).pts.push([x, y]),
    lineTo: (x, y) => calls.at(-1).pts.push([x, y]),
    closePath() {}, fill() {}, stroke: () => {},
  };
  const LineCalls = { LINE: { side: 0.10, base: 0.16 } };
  const ctx = { Math, b, LineCalls, PX: PXv, pos: [{ x: 0, y: -12 }, { x: 0, y: 12 }], PLAYERS: [{ heightM: 1.88 }], cam, W, H };
  vm.createContext(ctx);
  vm.runInContext(SRC + `
    var basePx = W < 700 ? 2 : 3; BW = Math.ceil(W / basePx) * PX; BH = Math.ceil(H / basePx) * PX; F = Math.min(BW * 0.63, BH * 0.95);
    var t = CAMS[cam](); CAM_BACK = t.back; CAM_H = t.h; CAM_X = t.x; HZ = horizonFor(t);
    this.api = { line, drawCourtLines, proj, q, COURT, AS };`, ctx);
  return { calls, ...ctx.api };
}

const CASES = [];
for (const cam of ["broadcast", "serve", "net", "pov"]) for (const PXv of [1, 2]) for (const [W, H] of [[400, 800], [1280, 800], [667, 375]]) CASES.push([cam, PXv, W, H]);

test("court lines: 4 fills (baselines + service lines), 7 strokes (sidelines, centre service line, centre marks), every camera", () => {
  for (const [cam, PXv, W, H] of CASES) {
    const r = rig(cam, PXv, W, H);
    r.drawCourtLines();
    const fills = r.calls.filter(c => c.kind === "fill"), strokes = r.calls.filter(c => c.kind === "stroke");
    const tag = `${cam} PX${PXv} ${W}x${H}`;
    assert.equal(fills.length, 4, `${tag}: fills`);
    assert.equal(strokes.length, 7, `${tag}: strokes`);
    const { L, SVC, DBL, SGL } = r.COURT;
    // each fill sits on one of the four court-horizontal lines and spans exactly its projected x extent
    const want = [[DBL, -L], [DBL, L], [SGL, -SVC], [SGL, SVC]].map(([hx, y]) => { const a = r.proj(-hx, y), c = r.proj(hx, y); return { y: a.y, x: Math.min(a.x, c.x), w: Math.abs(c.x - a.x) }; });
    for (const f of fills) {
      const m = want.find(o => Math.abs(o.x - f.x) < 1e-9 && Math.abs(o.w - f.w) < 1e-9);
      assert.ok(m, `${tag}: fill x ${f.x}..${f.x + f.w} is not a baseline/service line`);
      assert.ok(Math.abs(f.y + f.h / 2 - r.q(m.y)) <= 1 / (2 * r.AS) + 1e-9, `${tag}: fill centre within 1/(2·AS) of q(y)`);
    }
    for (const s of strokes) for (const [x] of s.pts) assert.equal(x, r.q(x), `${tag}: stroke x snapped by q()`);
  }
});

test("a tapered sideline whose screen |dx| >= |dy| is still stroked, never filled as a horizontal bar", () => {
  let tapered = 0;
  for (const [cam, PXv, W, H] of CASES) {
    const r = rig(cam, PXv, W, H), { L, DBL } = r.COURT;
    for (const sx of [-DBL, DBL]) {
      const p1 = r.proj(sx, -L), p2 = r.proj(sx, L);
      if (Math.abs(p2.x - p1.x) >= Math.abs(p2.y - p1.y)) tapered++;
      r.calls.length = 0; r.line(sx, -L, sx, L);
      assert.deepEqual(r.calls.map(c => c.kind), ["stroke"], `${cam} PX${PXv} ${W}x${H}: sideline x=${sx}`);
    }
  }
  assert.ok(tapered > 0, "at least one case exercises a sideline that the old |dx| >= |dy| rule would have filled");
});

test("rule in isolation: equal court y fills, any other line strokes", () => {
  const r = rig("broadcast", 1, 1280, 800);
  r.line(-3, 5, 3, 5); assert.equal(r.calls.at(-1).kind, "fill");
  r.line(-3, 5, 3, 5.001); assert.equal(r.calls.at(-1).kind, "stroke");
  r.line(-3, -5, 3, 5); assert.equal(r.calls.at(-1).kind, "stroke");   // diagonal with large screen dx
  r.line(0, -11.885, 0, -11.685); assert.equal(r.calls.at(-1).kind, "stroke");  // centre mark
});
