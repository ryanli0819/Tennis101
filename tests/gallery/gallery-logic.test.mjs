// Pure-logic tests for src/lockerroom/gallery.js (HQ-20261201-002.B prototype). Run: node --test tests/gallery/gallery-logic.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { GalleryLogic: L } = require("../../src/lockerroom/gallery.js");
const H = require("../../src/players/handedness.js");
const GD = L.GD, N = 22, deg = r => r * 180 / Math.PI;

test("geometry: phi_i = i·2π/N − θ, wrapped; depth scale (cos φ + c)/(1 + c); x = cx + R·sin φ", () => {
  assert.equal(L.cardDelta(0, 0, N), 0);
  assert.equal(L.cardDelta(1, 0, N), 1);
  assert.equal(L.cardDelta(21, 0, N), -1);                // wrap: the last pro is one step to the left of the first
  assert.equal(L.cardDelta(0, 21, N), 1);
  assert.ok(Math.abs(L.cardPhi(1, N) - 2 * Math.PI / N) < 1e-12);
  assert.equal(L.depthScale(0, GD.C), 1);
  assert.ok(Math.abs(L.depthScale(Math.PI / 2, GD.C) - GD.C / (1 + GD.C)) < 1e-12);
  assert.ok(L.depthScale(0.5, GD.C) < L.depthScale(0.2, GD.C), "farther round the cylinder = smaller");
  assert.ok(Math.abs(L.cardX(Math.PI / 2, 100, 40) - 140) < 1e-9);
  assert.equal(L.cardX(0, 100, 40), 100);
  for (let pos = -30; pos <= 30; pos += 0.37) for (let i = 0; i < N; i++) { const d = L.cardDelta(i, pos, N); assert.ok(d >= -N / 2 - 1e-9 && d < N / 2 + 1e-9); }
});

const TQ = L.tables(N), Q = p => Math.round(p * 1024);
test("culling: only ±70° is visible, at most 8 figure paints, always back to front, front card always painted (whole-number layout)", () => {
  const b = L.makeBufsQ(N), refs = [b.d, b.sc, b.order];
  let max = 0, saw9 = false;
  for (let pq = Q(-3); pq <= Q(25); pq += 13) {
    const pos = pq / 1024, m = L.layoutQ(pq, N, 400, 200, b);
    assert.ok(m <= GD.MAX_PAINTS, `pos ${pos}: ${m} paints`); max = Math.max(max, m);
    let raw = 0; for (let i = 0; i < N; i++) if (Math.abs(b.d[i]) <= L.CULL_U) raw++;
    if (raw > GD.MAX_PAINTS) saw9 = true;
    const nearest = L.mod(Math.floor(pq / 1024 + 0.5), N); let has = false;
    for (let k = 0; k < m; k++) {
      const i = b.order[k]; assert.ok(Math.abs(b.d[i]) <= L.CULL_U);
      if (i === nearest) has = true;
      if (k) assert.ok(b.sc[b.order[k - 1]] <= b.sc[i], "sorted back to front");
    }
    assert.ok(has, "the nearest card is always painted");
    if (raw > GD.MAX_PAINTS) {                              // the dropped card is the faded one at the edge
      for (let i = 0; i < N; i++) { let drawn = false; for (let k = 0; k < m; k++) if (b.order[k] === i) drawn = true; const phi = L.cardPhi(L.cardDelta(i, pos, N), N); if (!drawn && Math.abs(deg(phi)) <= GD.CULL_DEG) assert.ok(L.fadeFor(phi) < 0.35, "dropped card is already mostly faded: " + L.fadeFor(phi)); }
    }
  }
  assert.ok(max >= 7, "uses most of its budget: " + max);
  assert.ok(saw9, "N=22 at 16.4° spacing has windows with 9 cards inside ±70°, so the cap is exercised");
  assert.deepEqual([b.d, b.sc, b.order], refs, "pooled arrays are reused, never replaced");
  for (const a of [b.d, b.x, b.sc, b.al, b.order]) assert.ok(!(a instanceof Float32Array || a instanceof Float64Array), "layout buffers hold whole numbers");
  const m0 = L.layoutQ(0, N, 0, 1, b); const set = new Set(Array.from(b.order.slice(0, m0)));
  assert.ok(set.has(0) && set.has(3) && set.has(19) && !set.has(5) && !set.has(17), "at rest: ±3 steps (49°) in, ±5 steps (81.8°) out");
  assert.equal(set.has(4), set.has(18), "at rest the wall is symmetric: the tied ±4 cards (65.5°, nearly faded out) stay or go together");
  assert.equal(m0, 7, "at rest 7 cards are painted: the 9-card window is cut to the budget by dropping the faded pair");
  for (const pos of [5, -7, 22, 44 + 3]) { L.layoutQ(Q(pos), N, 0, 1, b); const sel = L.selectedIndex(pos, N); assert.equal(b.d[sel], 0, "an integer position puts that pro exactly at 0°: " + pos); }
});

test("layoutQ (whole numbers) agrees with the separate float helpers: x within 1.5 px, scale within 0.002, brightness within 1/32", () => {
  const b = L.makeBufsQ(N), cx = 123, R = 900;
  for (let pq = Q(-25); pq <= Q(25); pq += 177) {
    const pos = pq / 1024, m = L.layoutQ(pq, N, cx, R, b);
    for (let k = 0; k < m; k++) {
      const i = b.order[k], phi = L.cardPhi(L.cardDelta(i, pos, N), N);
      assert.ok(Math.abs(b.d[i] * 2 * Math.PI / L.CIRC - phi) < 0.0008, "angle");
      assert.ok(Math.abs(b.sc[i] / 4096 - L.depthScale(phi, GD.C)) < 0.002, "scale");
      assert.ok(Math.abs(b.x[i] - L.cardX(phi, cx, R)) < 1.5, "x " + b.x[i] + " vs " + L.cardX(phi, cx, R));
      assert.ok(Math.abs(b.al[i] / 32 - L.fadeFor(phi) * L.dimFor(phi)) <= 1 / 32 + 0.006, "brightness");
    }
  }
});

test("cards fade smoothly to nothing at the cull angle (no pop) and neighbours are dimmer", () => {
  assert.equal(L.fadeFor(0), 1); assert.equal(L.fadeFor(GD.FADE_FROM_DEG * Math.PI / 180), 1);
  assert.equal(L.fadeFor(GD.CULL_DEG * Math.PI / 180), 0);
  let prev = 1; for (let a = 50; a <= 70; a += 0.5) { const f = L.fadeFor(a * Math.PI / 180); assert.ok(f <= prev + 1e-12); prev = f; }
  assert.ok(L.dimFor(0.6) < L.dimFor(0) && L.dimFor(0) === 1);
});

test("snap, momentum and wrap-around", () => {
  assert.equal(L.snapTarget(2.3, 0), 2); assert.equal(L.snapTarget(2.6, 0), 3);
  assert.equal(L.snapTarget(2.1, 4), 3, "a flick adds inertia then snaps to the nearest pro (4 cards/s × 0.18 s = 0.72)");
  assert.equal(L.snapTarget(2.1, -4), 1);
  assert.equal(L.snapTarget(0, 1e6), GD.MAX_FLICK_STEPS, "a flick is capped");
  assert.equal(L.snapTarget(0, -1e6), -GD.MAX_FLICK_STEPS);
  assert.ok(Number.isInteger(L.snapTarget(7.77, 1.23)), "always lands on a pro");
  assert.equal(L.selectedIndex(-1, N), 21); assert.equal(L.selectedIndex(22, N), 0); assert.equal(L.selectedIndex(-23, N), 21); assert.equal(L.selectedIndex(0.49, N), 0); assert.equal(L.selectedIndex(0.5, N), 1);
  for (let d = 0; d <= 12; d += 0.5) { const t = L.snapDuration(d); assert.ok(t >= 0.35 && t <= 0.5, `snap ${d} → ${t}`); }
  assert.ok(GD.SNAP_S >= 0.35 && GD.SNAP_S <= 0.5 && GD.TURN_S >= 0.8 && GD.TURN_S <= 1.0 && GD.ROW_GAP_MS >= 60 && GD.ROW_GAP_MS <= 80, "ORDERS 2.1 ranges");
  assert.equal(GD.TURN_START_FRAC, 0.6, "Camera Director: the turn starts at 60 % of the snap");
  assert.ok(Math.abs(GD.TURN_START_FRAC * L.snapDuration(1) - 0.24) < 1e-12, "1 card: the turn starts 0.24 s in");
  assert.ok(Math.abs(GD.TURN_START_FRAC * L.snapDuration(4) - 0.6 * 0.49) < 1e-12, "a 4-card flick: 0.294 s in (snap time 0.40 + 3 × 0.03)");
});

/* ---- the snap: critically damped spring, whole numbers (Camera Director via INTERFACE.md: ζ 1, ω 14.583 rad/s, 2 % left at 0.40 s, cap 0.5 s) ---- */
const spring = (posQ, velQ, toQ, steps, hook) => {                         // steps = array of ms per step; returns the state after them all
  const a = Int32Array.of(posQ, velQ, toQ); let t = 0;
  for (const dt of steps) { L.springStepQ(a, 0, 1, 2, dt); t += dt; if (hook) hook(t, a); }
  return a;
};
const ms1 = n => new Array(n / 4).fill(4), ms16 = n => Array.from({ length: n }, (_, i) => (i % 3 === 2 ? 17 : 16));       // 4 ms steps (a 240 Hz display; the spring needs ≥ 4 ms per step to move the last units), and a 60 Hz pattern (16, 16, 17 = 49 ms per 3 frames)
const real = (t, w = GD.SPRING_OMEGA) => (1 + w * t) * Math.exp(-w * t);                 // closed form of the remaining fraction of a 1-step snap from rest

test("spring: ζ = 1, ω = 14.583 (GAME-DESIGN, Camera Director); 2 % of the distance is left at 0.40 s; no overshoot from rest", () => {
  assert.equal(GD.SPRING_ZETA, 1); assert.equal(GD.SPRING_OMEGA, 14.583); assert.equal(GD.SNAP_S, 0.4); assert.equal(GD.SNAP_MAX_S, 0.5);
  assert.ok(Math.abs(real(0.4) - 0.02) < 1e-4, "closed form: (1 + ωt)e^(−ωt) at 0.40 s = " + real(0.4));
  { const a = spring(0, 0, 1024, ms1(400)), left = (1024 - a[0]) / 1024; assert.ok(left > 0.016 && left < 0.025, "4 ms steps: left at 0.40 s = " + left); }
  const at = (ms, pattern) => { let t = 0; const a = Int32Array.of(0, 0, 1024); let prev = 0; for (const dt of pattern) { L.springStepQ(a, 0, 1, 2, dt); t += dt; if (t >= ms) break; assert.ok(a[0] >= prev - 1 && a[0] <= 1024 + 2, "monotone, no overshoot at t=" + t + " pos=" + a[0]); prev = a[0]; } return { t, a }; };
  const r = at(400, ms16(40)); assert.ok(r.t >= 400 && r.t <= 417); const left = (1024 - r.a[0]) / 1024; assert.ok(Math.abs(left - real(r.t / 1000)) < 0.004, `60 Hz: left ${left} vs closed form ${real(r.t / 1000)} at ${r.t} ms`);
  for (const ms of [100, 200, 300, 400, 500]) { const a = spring(0, 0, 1024, ms1(ms)); assert.ok(Math.abs((1024 - a[0]) - real(ms / 1000) * 1024) <= 4, `${ms} ms: ${1024 - a[0]} vs ${real(ms / 1000) * 1024}`); }
  const a5 = spring(0, 0, 1024, ms1(500)); const rem = (1024 - a5[0]) / 1024;
  assert.ok(rem > 0.0035 && rem < 0.0085, "at the 0.5 s cap 0.56 % is left (Camera Director): " + rem); assert.ok(Math.abs(a5[1]) / 1024 > 0.05 && Math.abs(a5[1]) / 1024 < 0.1, "and 0.072 cards/s: " + a5[1] / 1024);
});

test("spring: a 1-card snap is not at rest before the 0.5 s cap, so the cap is what ends it, at the integer; the rest test ends tiny retargets sooner", () => {
  const REST_POS = Math.round(GD.SPRING_REST_POS * 1024), REST_VEL = Math.round(GD.SPRING_REST_VEL * 1024);
  let rest = -1; spring(0, 0, 1024, ms1(900), (t, a) => { if (rest < 0 && Math.abs(a[0] - 1024) < REST_POS && Math.abs(a[1]) < REST_VEL) rest = t; });
  assert.ok(rest >= 440 && rest <= 600, "a 1-card snap is at rest (0.010 cards, 0.08 cards/s) at " + rest + " ms, about when the 0.5 s cap ends it");
  let tiny = -1; spring(0, 0, 9, ms1(900), (t, a) => { if (tiny < 0 && Math.abs(a[0] - 9) < REST_POS && Math.abs(a[1]) < REST_VEL) tiny = t; });
  assert.ok(tiny >= 0 && tiny <= 4, "a retarget of 9/1024 card (below the rest band) is at rest at the first check, at " + tiny + " ms");
});

test("spring: a retarget keeps the velocity (no jump); the old cubic jumped by 5.7 to 6.9 cards/s at 30/60/90 % (Camera Director, MEASURED on the model)", () => {
  for (const frac of [0.3, 0.6, 0.9]) {
    const t = Math.round(400 * frac), before = spring(0, 0, 1024, ms1(t));
    const v0 = before[1], a = Int32Array.of(before[0], before[1], 2048);          // the same state, a new target one card further: nothing else changes
    assert.equal(a[1], v0, "velocity carried over");
    let worst = 0, prevV = a[1]; for (let k = 0; k < 40; k++) { L.springStepQ(a, 0, 1, 2, 1); worst = Math.max(worst, Math.abs(a[1] - prevV)); prevV = a[1]; }
    assert.ok(worst / 1024 * 1000 < 0.6 * 1000 * 15 / 1000 * 1000 / 1000 + 400, "no velocity step: worst 1 ms change " + worst + " units");
    assert.ok(worst < 400, `worst change of velocity in one ms after a retarget at ${frac * 100} % = ${worst}/1024 cards/s (a cubic restart would add > 5000)`);
  }
  const rv = L.releaseVelocity;
  assert.equal(rv(0, 1, -3), 0, "a release moving away from the target hands over nothing"); assert.equal(rv(0, 0, 5), 0);
  assert.equal(rv(0, 1, 2), 2); assert.ok(Math.abs(rv(0, 1, 99) - GD.SPRING_OMEGA) < 1e-9, "limited to ω·distance: above it a critically damped spring overshoots once");
  assert.ok(Math.abs(rv(0, -2, -99) + 2 * GD.SPRING_OMEGA) < 1e-9);
  const a2 = Int32Array.of(0, Math.round(rv(0, 2, 99) * 1024), 2048); let over = 0; for (let k = 0; k < 900; k++) { L.springStepQ(a2, 0, 1, 2, 1); over = Math.max(over, a2[0] - 2048); } assert.ok(over <= 3, "a limited release does not overshoot: " + over);
});

test("spring: wrap-around — stepping from the last pro to the first and back lands on the right pro and the same layout", () => {
  const b1 = L.makeBufsQ(N), b2 = L.makeBufsQ(N);
  const a = spring(21 * 1024, 0, 22 * 1024, ms1(1000)); assert.ok(Math.abs(a[0] - 22 * 1024) <= 10, "within the rest band: " + (a[0] - 22 * 1024));
  assert.equal(L.selectedIndex(22, N), 0); assert.equal(L.selectedIndex(-1, N), 21);
  L.layoutQ(22 * 1024, N, 400, 200, b1); L.layoutQ(0, N, 400, 200, b2);
  assert.deepEqual(Array.from(b1.order.slice(0, b1.count)), Array.from(b2.order.slice(0, b2.count)), "position 22 is position 0 (same cards, same order)"); assert.equal(b1.count, b2.count);
  for (let k = 0; k < b1.count; k++) assert.equal(b1.x[b1.order[k]], b2.x[b2.order[k]]);
  const fl = spring(20 * 1024, 0, 24 * 1024, ms1(500)); assert.ok(fl[0] > 23.9 * 1024 && fl[0] <= 24 * 1024, "a 4-card flick across the seam is within 0.1 card at the cap: " + fl[0] / 1024);
  assert.equal(L.snapTarget(21.2, 5), 22, "a flick over the seam targets the next unwrapped card"); assert.equal(L.selectedIndex(L.snapTarget(21.2, 5), N), 0);
});

test("neighbour yaw (Camera's table, ORDERS item 2): YAW_K = 0.55; yawQ is the yaw-only factor |cos(0.55·φ)| (width for its height; 0.988 / 0.951 / 0.891 at 16.4 / 32.7 / 49.1°), the painted width is that × the depth scale; none at the front, symmetric", () => {
  assert.equal(GD.YAW_K, 0.55); L.tables(N);
  assert.equal(L.yawQ(0), 4096);
  for (const a of [10, 30, 50, 70]) {
    const d = Math.round(a / 360 * L.CIRC), want = Math.cos(GD.YAW_K * a * Math.PI / 180) * 4096;
    assert.ok(Math.abs(L.yawQ(d) - want) <= 2, a + "°: " + L.yawQ(d) + " vs " + want.toFixed(1)); assert.equal(L.yawQ(-d), L.yawQ(d));
  }
  let prev = 4096; for (let d = 0; d <= L.CULL_U; d++) { const y = L.yawQ(d); assert.ok(y <= prev && y > 0); prev = y; }
  assert.ok(L.yawQ(L.CULL_U) / 4096 > 0.78 && L.yawQ(L.CULL_U) / 4096 < 0.79, "at the 70° cull the yaw-only factor is 0.78");
  const T = L.tables(N);   // painted width ÷ front width = yaw factor × depth scale (the depth scale shrinks the height too): 0.969 / 0.88 / 0.74
  for (const [a, want] of [[16.4, 0.969], [32.7, 0.88], [49.1, 0.74]]) { const d = Math.round(a / 360 * L.CIRC); assert.ok(Math.abs(L.yawQ(d) / 4096 * T.sc[d] / 4096 - want) < 0.01, a + "° painted width ratio"); }
});

test("derived whole-number constants match GD: turn 900 ms, ease-back 400 ms, rows 70 ms apart", () => {
  const TURN_Q = Math.ceil(1024 * 1024 / (GD.TURN_S * 1000)), BACK_Q = Math.round(1024 * 1024 / (GD.SNAP_S * 1000)), ROW_Q = Math.round(1048576 / GD.ROW_GAP_MS);
  assert.equal(TURN_Q, 1166); assert.ok(((900 * TURN_Q) >> 10) >= 1024, "u reaches 1024 by 900 ms"); assert.ok(((895 * TURN_Q) >> 10) < 1024);
  assert.equal(BACK_Q, 2621); assert.ok(((400 * BACK_Q) >> 10) >= 1023, "a turned pro is back to facing away in 0.4 s");
  for (let k = 0; k < 14; k++) { assert.equal(((k * 70 + 1) * ROW_Q) >> 20, k, "row " + k + " is due at " + k * 70 + " ms"); assert.ok((((k + 1) * 70 - 1) * ROW_Q >> 20) <= k); }
});

test("stat rows: every number comes from the sources; a missing source is a dash and is listed as a gap", () => {
  const P = { id: "zz", heightM: 1.234, weightKg: 56 };
  const src = { bodyFor: () => ({ reach: 7.771, top: 8.88, accel: 9.99 }), getSkills: () => ({ speed: 3, agility: 14 }), PLAYER_SKILLS: { zz: {} }, SKILLS: [{ id: "speed", name: "Speed" }, { id: "agility", name: "Agility" }, { id: "serve", name: "Serve" }], HANDEDNESS: { lefty: () => true } };
  const r = L.statRows(P, src), t = Object.fromEntries(r.tiles.map(x => [x.key, x.t]));
  assert.deepEqual(t, { height: "1.23", weight: "56", reach: "7.77", hand: "LEFT", top: "8.9", accel: "10.0" });
  assert.deepEqual(r.skills.map(s => s.t), ["3", "14", "—"], "a skill the source lacks shows a dash");
  const unrated = L.statRows(P, { ...src, PLAYER_SKILLS: {} });
  assert.deepEqual(unrated.skills.map(s => s.t), ["—", "—", "—"], "a pro without a PLAYER_SKILLS row: every bar is a dash, never a neutral 10");
  assert.ok(unrated.skills.every(s => s.gap && s.frac === 0 && s.value === null)); assert.ok(unrated.gaps.includes("PLAYER_SKILLS(zz)"), "and the gap is listed");
  assert.ok(L.statRows(P, { ...src, PLAYER_SKILLS: undefined }).gaps.includes("PLAYER_SKILLS(zz)"), "no PLAYER_SKILLS table at all is a gap too");
  assert.equal(r.skills[1].frac, 0.7); assert.equal(r.skills[2].frac, 0);
  assert.deepEqual(r.gaps, ["skill serve(zz)"]);
  const r2 = L.statRows({ id: "q" }, { bodyFor: () => { throw new Error("x"); }, getSkills: () => null, SKILLS: [{ id: "speed", name: "Speed" }], HANDEDNESS: { lefty: () => { throw new Error("no row"); } } });
  assert.ok(r2.tiles.every(x => x.t === "—" && x.gap), "every tile is a dash when no source answers");
  assert.deepEqual(r2.skills.map(s => s.t), ["—"]);
  assert.ok(r2.gaps.length >= 8);
  const r3 = L.statRows({ id: "q", heightM: NaN, weightKg: "70" }, { bodyFor: () => ({ reach: Infinity, top: undefined, accel: null }), getSkills: () => ({ speed: NaN }), SKILLS: [{ id: "speed", name: "Speed" }] });
  assert.equal(r3.tiles[0].t, "—"); assert.equal(r3.tiles[1].t, "—", "a string is not a number"); assert.equal(r3.tiles[2].t, "—"); assert.equal(r3.tiles[4].t, "—"); assert.equal(r3.skills[0].t, "—");
  const other = L.statRows(P, { ...src, bodyFor: () => ({ reach: 1.5, top: 2.5, accel: 3.5 }) });
  assert.notDeepEqual(other.tiles.map(x => x.t), r.tiles.map(x => x.t), "changing the source changes the panel: nothing is hard-coded");
});

test("panel TOP / ACCEL / REACH come from bodyFor (the game's skill-adjusted body), with no body-only fallback", () => {
  const P = { id: "zz", heightM: 1.9, weightKg: 80 }, base = { SKILLS: [{ id: "speed", name: "Speed" }], getSkills: () => ({ speed: 10 }), PLAYER_SKILLS: { zz: {} }, HANDEDNESS: { lefty: () => false } };
  const bodyOnly = { reach: 1.5, top: 6.0, accel: 20.0 }, adjusted = { reach: 1.5, top: 7.3333, accel: 24.84 };
  const t = r => Object.fromEntries(r.tiles.map(x => [x.key, x.t]));
  const withFor = L.statRows(P, { ...base, bodyStats: () => bodyOnly, bodyFor: () => adjusted });
  assert.equal(t(withFor).top, "7.3"); assert.equal(t(withFor).accel, "24.8"); assert.equal(t(withFor).reach, "1.50", "the tiles show bodyFor, never bodyStats");
  const onlyBodyStats = L.statRows(P, { ...base, bodyStats: () => bodyOnly });
  assert.deepEqual([t(onlyBodyStats).reach, t(onlyBodyStats).top, t(onlyBodyStats).accel], ["—", "—", "—"], "a source with only bodyStats shows dashes: no body-only fallback (G2)");
  assert.ok(onlyBodyStats.gaps.includes("bodyFor(zz)"), "and the gap is listed");
  const moved = L.statRows(P, { ...base, bodyFor: () => ({ ...adjusted, top: adjusted.top * 1.1 }) });
  assert.notEqual(t(moved).top, t(withFor).top, "a changed skill-adjusted input changes the panel");
});

test("G4 handedness label from src/players/handedness.js: LEFT only for Shelton, Tien, Nadal", () => {
  const lefts = H.ids.filter(id => L.handLabel(id, H) === "LEFT").sort();
  assert.deepEqual(lefts, ["nadal", "shelton", "tien"]);
  assert.equal(H.ids.length, 22);
  for (const id of H.ids) assert.ok(["LEFT", "RIGHT"].includes(L.handLabel(id, H)), id);
  assert.equal(L.handLabel("not-a-pro", H), null, "an id with no sourced row is not guessed");
  const origErr = console.error; console.error = () => {}; try { assert.equal(L.handLabel("not-a-pro", H), null); } finally { console.error = origErr; }
  assert.equal(L.handLabel("x", null), null);
});

test("looks: every pro has an outfit for every court and a skin tone (no default for a missing datum)", () => {
  const win = { ROSTER: [] }; vm.runInNewContext(readFileSync(new URL("../../src/players/looks.js", import.meta.url), "utf8"), { window: win, console });
  const ids = Object.keys(win.LOOKS); assert.equal(ids.length, 22);
  for (const id of ids) {
    const l = win.LOOKS[id]; assert.ok(l.skin, id + " skin");
    if (id === "sinner" || id === "alcaraz") continue;           // their outfits live in the ROSTER inline in index.html; the browser test covers them
    for (const s of ["hard", "clay", "grass"]) assert.doesNotThrow(() => L.outfitFor({ id, skin: l.skin, outfits: l.outfits }, s), id + " " + s);
  }
  assert.throws(() => L.outfitFor({ id: "q", skin: "#fff", outfits: { hard: { shirt: "#fff", shorts: "#000" } } }, "clay"), /no outfit for player q on "clay"/);
  assert.throws(() => L.outfitFor({ id: "q", outfits: { hard: { shirt: "#fff", shorts: "#000" } } }, "hard"), /no skin tone/);
  assert.deepEqual(H.ids.slice().sort(), ids.slice().sort(), "looks and handedness cover the same 22 ids");
});

test("accent policy (Ryan, Dec 2, 2026): text is ALWAYS white, the accent colour only fills; no accent = a gap and a neutral fill", () => {
  const none = L.accentStyle(null); assert.deepEqual({ ...none }, { gap: true, hex: null, fill: "#8b9cbc" });
  assert.equal(L.accentStyle({ hex: "not a colour" }).gap, true);
  for (const hex of ["#233a6e", "#e9ff5a", "#2f6fd0", "#ffffff", "#000000"]) {   // dark, light, mid, extremes: the same rule for every colour
    const a = L.accentStyle({ hex }); assert.deepEqual({ ...a }, { gap: false, hex, fill: hex }, hex);
    assert.ok(!("banner" in a) && !("text" in a) && !("ratio" in a), "no per-colour text rule is left: " + Object.keys(a));
  }
  assert.ok(!("contrast" in L) && !("relLum" in L), "the contrast maths is deleted with the rule that used it");
  assert.equal(L.shade("#808080", 0) , "#808080");
});

test("seats: names (the duplicate-pick rule is decided, there is no rule left to test)", () => {
  assert.ok(!("canPick" in L), "DUPLICATE_PICK = allow: the \"block\" path and canPick() are deleted");
  assert.equal(L.titleName({ first: "Jannik", last: "SINNER" }), "Jannik Sinner");
  assert.equal(L.titleName({ first: "Félix", last: "AUGER-ALIASSIME" }), "Félix Auger-Aliassime");
  assert.equal(L.titleName({ first: "Alex", last: "DE MINAUR" }), "Alex De Minaur");
});

test("ONE frozen block records Ryan's three decisions of Dec 2, 2026", () => {
  assert.ok(Object.isFrozen(L.OPEN_DECISIONS));
  assert.deepEqual({ ...L.OPEN_DECISIONS }, { DUPLICATE_PICK: "allow", ACCENT: "white text, colour on fills", RESELECT: "stay" });
  assert.ok(!("RESELECT" in GD) && !("DUPLICATE_PICK" in GD) && !("ACCENT" in GD), "not scattered in GD");
});

test("seams: no stubs are left; every module is required; poses: Fils relaxed (his crossed pose breaks the 30 deg limit), everyone else crossed", () => {
  assert.deepEqual([...L.SEAMS], ["HeadPaint", "Portrait", "GalleryData", "GalleryPose", "LockerVenues"]);
  const src = readFileSync(new URL("../../src/lockerroom/gallery.js", import.meta.url), "utf8");
  assert.ok(!/STUBS|stub: true/.test(src), "the four stubs are deleted (no fallback)");
  assert.equal(L.POSE_DEFAULT, "arms_crossed_shrug");
  assert.deepEqual({ ...L.POSE_BY_PRO }, { fils: "arms_relaxed_hang" });
  assert.equal(L.poseFor("fils"), "arms_relaxed_hang"); assert.equal(L.poseFor("sinner"), "arms_crossed_shrug");
  const GP = require("../../src/body/gallery-pose.js");
  for (const id of ["fils", "sinner"]) assert.ok(GP.POSES[L.poseFor(id)], "GalleryPose knows " + L.poseFor(id));
});

test("loading the file in node defines logic only (no document, window, listener or timer)", () => {
  assert.ok(Object.isFrozen(L)); assert.equal(typeof L.layoutQ, "function");
  assert.equal(typeof globalThis.Gallery, "undefined"); assert.equal(typeof globalThis.GalleryLogic, "undefined");
});

test("RESELECT = stay (Ryan, Dec 2, 2026): the hold / restart machinery and its throw-on-bad-value are gone", () => {
  assert.ok(!("reselectBase" in L), "no rule function: there is one behaviour"); assert.ok(!("EASE_BACK" in GD) && !("RESELECT_HOLD" in GD));
});

test("venues: four locker rooms, each on its own court surface; an unknown venue throws (no default)", () => {
  const V = require("../../src/lockerroom/venues.js");
  assert.deepEqual(V.VENUES.map(v => v.id), ["wimbledon", "roland-garros", "us-open", "australian-open"]);
  assert.deepEqual(V.VENUES.map(v => v.surface), ["grass", "clay", "hard", "hard"]);
  assert.deepEqual(V.forSurface("hard"), ["us-open", "australian-open"]);
  assert.throws(() => V.get("queens"), /unknown venue "queens".*no default venue/);
  assert.throws(() => V.get(undefined), /no default venue/);
  const keys = ["wall0", "wall1", "locker", "lockerHi", "lockerLo", "plate", "trim", "trim2", "floor0", "floor1", "bannerInk", "bannerFill"];
  for (const v of V.VENUES) { assert.ok(Object.isFrozen(v)); for (const k of keys) assert.match(v[k], /^#[0-9a-f]{6}$/i, v.id + " " + k); assert.equal(v.light.length, 3); }
  const sigs = new Set(V.VENUES.map(v => v.wall0 + v.locker + v.floor0)); assert.equal(sigs.size, 4, "every room looks different");
  // a recorder stands in for a 2D context: the room paints with no throw, on every venue, and names its banner
  for (const v of V.VENUES) {
    const calls = []; const grad = { addColorStop() {} };
    const g = new Proxy({}, { get: (t, k) => k in t ? t[k] : (k === "createLinearGradient" || k === "createRadialGradient" ? () => grad : (...a) => { calls.push([k, ...a]); }), set: (t, k, x) => { t[k] = x; return true; } });
    V.draw(g, 400, 560, 200, 504, 200, v.id); V.paintSpot(g, 100, 40, v.id);
    assert.ok(calls.some(c => c[0] === "fillText" && c[1] === v.banner), v.id + " banner");
    assert.ok(calls.filter(c => c[0] === "fillRect").length > 100, v.id + " lockers drawn");
  }
});

test("accents (gallery-data.js): every pro on every court gets his signature colour from colors.js (GAME-DESIGN), bars >= 3:1 on the panel, text stays white", () => {
  const win = { ROSTER: [] };
  vm.runInNewContext(readFileSync(new URL("../../src/players/looks.js", import.meta.url), "utf8"), { window: win, console });
  const roster = Object.entries(win.LOOKS).map(([id, l]) => ({ id, skin: l.skin, outfits: l.outfits || (id === "sinner" ? { hard: { shirt: "#1f2f4a" }, clay: { shirt: "#141418" }, grass: { shirt: "#f4f4f0" } } : { hard: { shirt: "#3c3f45", shirtLow: "#a3a7ad" }, clay: { shirt: "#ef6a2c" }, grass: { shirt: "#f4f4f0" } }), shirt: "#23b59c" }));
  const ctx = { ROSTER: roster, console }; ctx.window = ctx; ctx.globalThis = ctx;
  vm.runInNewContext(readFileSync(new URL("../../src/players/colors.js", import.meta.url), "utf8"), ctx);
  vm.runInNewContext(readFileSync(new URL("../../src/lockerroom/gallery-data.js", import.meta.url), "utf8"), ctx);
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(u => u <= 0.03928 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  let worst = 99;
  for (const P of roster) for (const s of ["hard", "clay", "grass"]) {
    const e = ctx.GalleryData.get(P.id, s); assert.ok(e, P.id);
    if (!e.accent) { assert.ok(e.gap, "a missing accent says why"); continue; }
    assert.equal(e.accent.label, "GAME-DESIGN"); assert.match(e.accent.hex, /^#[0-9a-f]{6}$/);
    worst = Math.min(worst, cr(e.accent.hex, "#0e1729"));
  }
  assert.ok(worst >= 3, "every accent fill is at least 3:1 on #0e1729: worst " + worst.toFixed(2));
  assert.ok(cr("#eef3fb", "#0e1729") >= 4.5, "stat text (white) on the panel");
  assert.equal(ctx.GalleryData.get("nobody", "hard"), null);
  assert.throws(() => ctx.GalleryData.get("sinner", "carpet"), /surface must be/);
  assert.equal(ctx.GalleryData.get("sinner", "grass").accent.hex.length, 7);
});
