// Ball drawn at true size (HQ-20261118-003) with a near-side readability boost (0a7cb6d):
// the ball, its shadow and the court lines go through the same proj().s. The unboosted radius
// is the real ITF size with a GAME-DESIGN 0.5 design-px floor; ballBoost(y) then scales the
// drawn ball and its shadow. A ball landing exactly on the far baseline (ITF Rule 12: a ball
// touching a line is in) is drawn overlapping it.
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const grab = (re) => { const m = html.match(re); assert.ok(m, String(re)); return m[0]; };
const SRC = [
  grab(/const COURT = [^\n]*/),
  grab(/const CAMS = \{[\s\S]*?\n\};/),
  grab(/const horizonFor = [^\n]*/),
  grab(/function proj\(x, y, z = 0\) \{[\s\S]*?\n\}/),
  grab(/const BALL_R = [\s\S]*?function ballRadiusPx\([^)]*\)[^\n]*/),
].join("\n").replace(/^(const|let) /gm, "var ");
const REAL_R = 0.0335;                     // SOURCED: ITF Rules of Tennis 2026 Appendix I, 6.54–6.86 cm diameter
                                          // https://www.world.tennis/media/7221/2026-rules-of-tennis-english.pdf
const COURT_L = Number(SRC.match(/COURT = \{ L: ([0-9.]+)/)[1]);  // taken from the extracted COURT, not a second literal

// One camera set up the way the game does it (resize + updateCamera at rest, drawServeInset for the inset).
function camera(cam, PXv, W = 1280, H = 720) {
  const ctx = { Math, PX: PXv, pos: [{ x: 0, y: -COURT_L - 0.05 }, { x: 0, y: COURT_L + 0.05 }], PLAYERS: [{ heightM: 1.88 }] };
  vm.createContext(ctx);
  vm.runInContext(SRC + `
    var basePx = W < 700 ? 2 : 3; BW = Math.ceil(W / basePx) * PX; BH = Math.ceil(H / basePx) * PX; F = Math.min(BW * 0.63, BH * 0.95);
    var t = CAMS[cam === "inset" ? "broadcast" : cam](); CAM_BACK = t.back; CAM_H = t.h; CAM_X = t.x; HZ = horizonFor(t);
    if (cam === "inset") { PX = 1; var p = pos[1], d = p.y + CAM_BACK; F = 0.86 * 78 * d / 3.5; BW = 60; BH = 78; CAM_X = p.x; HZ = 78 * 0.93 - CAM_H * F / d; }
    this.api = {
      line(y) { const a = proj(0, y); return cam === "inset" ? { y0: a.y - 0.5, y1: a.y + 0.5 }     // inset baseline: fillRect(a.y - 0.5, 1)
        : { y0: Math.round(a.y) + (PX % 2 ? 0.5 : 0) - PX / 2, y1: Math.round(a.y) + (PX % 2 ? 0.5 : 0) + PX / 2 }; },   // line(): lineWidth PX
      ball(y, z = 0) {
        const p = proj(0, y, z);
        return { y: p.y, r: ballRadiusPx(p, y), rUnboosted: ballRadiusPx(p), s: p.s, boost: ballBoost(y) };
      },
      ballBoost, BALL_R, BALL_R_PX_MIN, BALL_BOOST_NEAR, BALL_BOOST_FAR, COURT,
      PX: () => PX, BH: () => BH,
    };`, Object.assign(ctx, { cam, W, H }));
  return ctx.api;
}
const overlaps = (b, l) => b.y + b.r > l.y0 && b.y - b.r < l.y1;
const CASES = [["broadcast", 2], ["serve", 2], ["inset", 2], ["broadcast", 1], ["serve", 1], ["inset", 1]];

test("a ball landing exactly on the far baseline is drawn overlapping the line, per camera, at PX 2 and 1", () => {
  for (const [cam, PXv] of CASES) {
    const c = camera(cam, PXv), L = c.COURT.L, b = c.ball(L), l = c.line(L);
    const unb = { y: b.y, r: b.rUnboosted };
    assert.ok(b.y >= 0 && b.y <= c.BH(), `${cam} PX${PXv}: far baseline on screen`);
    // Unboosted overlap keeps the original true-size contract; boosted is what the game draws (1.25× at the far baseline).
    assert.ok(overlaps(unb, l), `${cam} PX${PXv}: unboosted ball ${b.y.toFixed(2)}±${b.rUnboosted.toFixed(2)} vs line ${l.y0}..${l.y1}`);
    assert.ok(overlaps(b, l), `${cam} PX${PXv}: boosted ball ${b.y.toFixed(2)}±${b.r.toFixed(2)} vs line ${l.y0}..${l.y1}`);
    // its shadow at the bounce (z = 0) is the same disc on the ground: drawShadows uses ballRadiusPx(proj(sx, sy), ball.y)
    assert.ok(overlaps({ y: b.y, r: b.r * 0.42 }, l), `${cam} PX${PXv}: shadow`);
  }
  assert.match(html, /g = proj\(sx, sy\), r = ballRadiusPx\(g, ball\.y\)/, "shadow sized by ballRadiusPx(g, ball.y)");
  assert.match(html, /const p = proj\(ball\.x, ball\.y, ball\.z\), r = ballRadiusPx\(p, ball\.y\)/, "ball sized by ballRadiusPx(p, ball.y)");
});

test("far-ball true radius 0.0335 m and the 0.5 design-px floor hold at the far baseline; near-side boost does not apply there", () => {
  for (const [cam, PXv] of CASES) {
    const c = camera(cam, PXv), L = c.COURT.L, PXc = c.PX(), b = c.ball(L);
    const real = REAL_R * b.s;
    const floor = 0.5 * PXc;             // GAME-DESIGN: BALL_R_PX_MIN = 0.5 design-px, applied to the unboosted radius
    assert.equal(c.BALL_R, REAL_R, "BALL_R stays the sourced ITF radius");
    assert.equal(c.BALL_R_PX_MIN, 0.5, "BALL_R_PX_MIN stays the GAME-DESIGN half-pixel floor");
    // Floor is applied to the unboosted radius; boost multiplies after.
    assert.ok(Math.abs(b.rUnboosted - Math.max(real, floor)) < 1e-9, `${cam} PX${PXv}: unboosted r ${b.rUnboosted} vs max(real ${real}, floor ${floor})`);
    assert.ok(2 * b.rUnboosted <= Math.max(2 * real, PXc) + 1e-9, `${cam} PX${PXv}: unboosted diameter never bigger than max(real, one line width)`);
    // MEASURED: drawn far ball = unboosted (floored) radius × ballBoost(far baseline), not × the near-side 2×.
    assert.equal(b.boost, 1.25, `${cam} PX${PXv}: far-baseline boost is 1.25, not the near-side 2.0`);
    assert.ok(Math.abs(b.r - b.rUnboosted * b.boost) < 1e-9, `${cam} PX${PXv}: drawn r ${b.r} vs unboosted ${b.rUnboosted} × boost ${b.boost}`);
    assert.ok(Math.abs(b.r - b.rUnboosted * c.BALL_BOOST_FAR) < 1e-9, `${cam} PX${PXv}: far ball uses BALL_BOOST_FAR, not near`);
    assert.ok(Math.abs(b.r - b.rUnboosted * c.BALL_BOOST_NEAR) > 1e-9, `${cam} PX${PXv}: near-side 2× boost does not affect the far ball`);
    // MEASURED: the 0.5 design-px floor binds on broadcast and serve at the far baseline; inset true size is already above the floor.
    if (cam === "broadcast" || cam === "serve") assert.ok(real < floor, `${cam} PX${PXv}: floor binds (true ${real} < floor ${floor})`);
    if (cam === "inset") assert.ok(real > floor, `${cam} PX${PXv}: inset true size ${real} is above the floor ${floor}`);
  }
});

test("on broadcast a ball 1 m past the far baseline no longer touches the drawn line (the old 3x ball did)", () => {
  for (const PXv of [2, 1]) {
    const c = camera("broadcast", PXv), L = c.COURT.L;
    assert.ok(!overlaps(c.ball(L + 1.0), c.line(L)), `PX${PXv}`);
  }
});

test("ballBoost is 2× at the near baseline, 1.625× at the net, 1.25× at the far baseline; easing starts at y=−L and reaches full far strength at y=+L", () => {
  const c = camera("broadcast", 2), L = c.COURT.L, eps = 1e-9;
  // MEASURED from the extracted ballBoost(y) on origin/main (ecc5eba). Constants are GAME-DESIGN (0a7cb6d).
  assert.equal(L, 11.885, "COURT.L metres (same figure the court is drawn with)");
  assert.equal(c.BALL_BOOST_NEAR, 2.0);
  assert.equal(c.BALL_BOOST_FAR, 1.25);
  assert.equal(c.ballBoost(-L), 2.0);                 // MEASURED: near baseline y = −11.885 m
  assert.equal(c.ballBoost(0), 1.625);                // MEASURED: net y = 0 m  (midpoint of 2.0 and 1.25)
  assert.equal(c.ballBoost(L), 1.25);                 // MEASURED: far baseline y = +11.885 m
  // Easing starts just past the near baseline (clamped at 2.0 for y ≤ −L) and reaches full far strength at y = +L (clamped for y ≥ +L).
  assert.equal(c.ballBoost(-L - 1), 2.0);
  assert.equal(c.ballBoost(-L - eps), 2.0);
  assert.ok(c.ballBoost(-L + eps) < 2.0, "easing has started by y = −L + 1e-9 m");
  assert.ok(c.ballBoost(L - eps) > 1.25, "full far strength not yet reached at y = +L − 1e-9 m");
  assert.equal(c.ballBoost(L + eps), 1.25);
  assert.equal(c.ballBoost(L + 1), 1.25);
  // Linear in y between the baselines (closed form of the extracted function).
  const closed = (y) => 2.0 + (1.25 - 2.0) * Math.min(1, Math.max(0, (y + L) / (2 * L)));
  for (const y of [-L, -6.4, 0, 6.4, L, -20, 20]) assert.equal(c.ballBoost(y), closed(y), `boost at y=${y}`);
});
