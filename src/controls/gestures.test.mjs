// HQ-20261118-002.GP.1: touch gesture classifier. Run: node --test src/controls/gestures.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { create } = createRequire(import.meta.url)("./gestures.js");

const tap = (g, id, x, y, t, ms = 80) => { g.down(id, x, y, t); return g.up(id, x, y, t + ms); };
const swipe = (g, id, x, y, dx, dy, t, ms = 120) => { g.down(id, x, y, t); g.move(id, x + dx / 2, y + dy / 2); return g.up(id, x + dx, y + dy, t + ms); };

test("double-tap = split; a single tap does nothing", () => {
  const g = create();
  assert.equal(tap(g, 1, 300, 500, 0), null);
  assert.equal(tap(g, 2, 304, 503, 250), "split");
  assert.equal(tap(g, 3, 300, 500, 420), null, "a third tap starts over");
});
test("taps too far apart in time or space are not a double-tap", () => {
  const g = create();
  tap(g, 1, 300, 500, 0); assert.equal(tap(g, 2, 300, 500, 700), null);
  const h = create();
  tap(h, 1, 100, 500, 0); assert.equal(tap(h, 2, 300, 500, 150), null);
});
test("flick down = slide, sideways = slice, up = route pick, down-diagonals = nothing", () => {
  const g = create();
  assert.equal(swipe(g, 1, 300, 400, 0, 80, 0), "slide");
  assert.equal(swipe(g, 2, 300, 400, 90, 10, 1000), "slice");
  assert.equal(swipe(g, 3, 300, 400, -90, 5, 2000), "slice");
  assert.equal(swipe(g, 4, 300, 400, 0, -90, 3000), "pickC", "up / toward the opponent picks the center route (HQ-20261129-003)");
  assert.equal(swipe(g, 5, 300, 400, 60, 60, 4000), null, "diagonal");
});
test("long press, slow drag and short wiggle do nothing", () => {
  const g = create();
  assert.equal(tap(g, 1, 300, 500, 0, 600), null, "long press");
  assert.equal(swipe(g, 2, 300, 400, 0, 120, 1000, 600), null, "slow drag = stick");
  assert.equal(swipe(g, 3, 300, 400, 0, 25, 2000), null, "under the flick distance");
});
test("two-finger tap (pause) and its second finger never count", () => {
  const g = create();
  g.down(1, 100, 500, 0); g.down(2, 300, 500, 30);
  assert.equal(g.up(1, 100, 500, 120), null); assert.equal(g.up(2, 300, 500, 140), null);
  // a two-finger tap right after a one-finger tap must not complete a double-tap either
  const h = create();
  tap(h, 9, 300, 500, 0);
  h.down(1, 300, 500, 150); h.down(2, 320, 500, 170);
  assert.equal(h.up(1, 300, 500, 230), null); assert.equal(h.up(2, 320, 500, 240), null);
  // two two-finger taps in a row are not a double-tap
  const k = create();
  k.down(1, 100, 500, 0); k.down(2, 300, 500, 20); k.up(1, 100, 500, 100); k.up(2, 300, 500, 110);
  k.down(3, 100, 500, 250); k.down(4, 300, 500, 260);
  assert.equal(k.up(3, 100, 500, 330), null); assert.equal(k.up(4, 300, 500, 340), null);
});
test("free finger works while the stick finger is held", () => {
  const g = create();
  g.down(1, 80, 600, 0); g.move(1, 120, 600);              // stick held since t=0
  assert.equal(tap(g, 2, 300, 500, 1000), "split", "one tap of a free finger while the stick is held = split at once");
  assert.equal(g.downTime(), 1000, "timed from the touch, not the lift");
  assert.equal(tap(g, 3, 300, 500, 1200), "split");
  assert.equal(swipe(g, 4, 300, 400, 0, 80, 2000), "slide");
  assert.equal(swipe(g, 5, 300, 400, 80, 0, 3000), "slice");
  assert.equal(g.up(1, 120, 600, 4000), null, "the stick finger lifting after a long hold is not a gesture");
});
test("three fingers: nothing", () => {
  const g = create();
  g.down(1, 80, 600, 0);
  g.down(2, 200, 500, 1000); g.down(3, 300, 500, 1400);
  assert.equal(g.up(2, 200, 500, 1450), null); assert.equal(g.up(3, 300, 500, 1460), null);
});
test("cancel forgets the finger", () => {
  const g = create();
  g.down(1, 300, 500, 0); g.cancel(1);
  assert.equal(g.up(1, 300, 500, 50), null);
});

// HQ-20261129-003.GP.1: route-pick sectors (θ: 0° = right, 90° = up). Slide and slice sectors are unchanged.
const at = (deg, len = 60) => { const g = create(), r = deg * Math.PI / 180; return swipe(g, 1, 300, 400, len * Math.cos(r), -len * Math.sin(r), 0); };
test("route picks: up = pickC within ±22.5°, up-right 38–67.5°, up-left 112.5–142°", () => {
  for (const a of [67.5, 80, 90, 100, 112.5]) assert.equal(at(a), "pickC", `${a}°`);
  for (const a of [38, 45, 60, 67]) assert.equal(at(a), "pickR", `${a}°`);
  for (const a of [113, 120, 135, 142]) assert.equal(at(a), "pickL", `${a}°`);
});
test("route picks: guard band 33.7–38° does nothing; slice still owns ≤33.69°; slide and down-diagonals unchanged", () => {
  for (const a of [34, 36, 37.9, 142.1, 144, 146]) assert.equal(at(a), null, `${a}°`);
  for (const a of [0, 20, 33.5, 146.5, 180, 200, 213.5, 330]) assert.equal(at(a), "slice", `${a}°`);
  for (const a of [240, 270, 300]) assert.equal(at(a), "slide", `${a}°`);
  for (const a of [220, 235, 305, 320]) assert.equal(at(a), null, `${a}°`);
});
test("route picks need a real flick: short, slow or two-finger up moves do nothing", () => {
  assert.equal(at(90, 30), null, "under FLICK_PX");
  const g = create();
  g.down(1, 300, 400, 0); assert.equal(g.up(1, 300, 330, 400), null, "slower than FLICK_MS (a held stick drag up)");
  g.down(2, 100, 400, 1000); g.down(3, 300, 400, 1050);           // two fingers together (pause family): never a pick
  assert.equal(g.up(3, 300, 320, 1150), null); assert.equal(g.up(2, 100, 400, 1160), null);
});

// Dec 2 (Ryan: phone controls by screen size): distances scale with the short side of the screen.
test("screen scale: reference phone 1, small phone ≥ 0.85, tablet ≤ 1.6, and the flick distance follows it", () => {
  const { scaleFor } = createRequire(import.meta.url)("./gestures.js");
  assert.equal(scaleFor(390, 844), 1); assert.equal(scaleFor(844, 390), 1, "landscape: same short side");
  assert.equal(scaleFor(320, 568), 0.85); assert.equal(scaleFor(1024, 1366), 1.6);
  const g = create(); g.setScreen(1024, 1366);
  assert.equal(swipe(g, 1, 300, 400, 0, 50, 0), null, "50 px is not a flick on a tablet (needs 64)");
  assert.equal(swipe(g, 2, 300, 400, 0, 70, 1000), "slide");
});
test("a finger the game consumed (a dash) still holds the stick, and its lift is no gesture", () => {
  const g = create();
  g.down(1, 80, 600, 0); g.consume(1);
  assert.equal(tap(g, 2, 300, 500, 1000), "split");
  assert.equal(g.up(1, 80, 700, 1100), null);
});
