// Foot-locked walk-on gait. Stance foot drift must be 0, pelvis rotation must stay inside Perry's
// published range, and ground speed must equal stride × cadence. The old run-cycle clock (phase not
// tied to distance) is the mutant: it skates, and this file goes red if advance() is put back to that.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const G = require("../src/animation/walk-gait.js");
const H = require("../src/players/handedness.js");
const SEG = require("../src/body/segment-table.js");
const D = require("../src/walkon/walkon-data.js");

const DT = 1 / 120;
const ROT_DEG = 5, OBL_DEG = 4, SAG_DEG = 2;

function deg(rad) { return rad * 180 / Math.PI; }

function walk(H, mode, seconds) {
  const st = G.make();
  G.seed(st, 0, 0, 0, 1, H, mode);
  const frames = [];
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    G.advance(st, DT, H, 0, 1e6, mode);
    frames.push({
      x: st.x, y: st.y, lx: st.lx, ly: st.ly, rx: st.rx, ry: st.ry,
      lHold: st.lHold, rHold: st.rHold, rot: st.rot, obl: st.obl, sag: st.sag,
      alongL: st.alongL, alongR: st.alongR, armL: st.armL, armR: st.armR,
      speedUsed: st.speedUsed, cadenceUsed: st.cadenceUsed, stride: st.stride, cadence: st.cadence, speed: st.speed,
    });
  }
  return { st, frames };
}

/* The pre-fix walk: body moves at `sp` while a run-cycle stance foot sweeps in body space.
   place() used to do `p.run += dt * (0.4 + sp / 3)` and Anim advanced phase by
   (0.9 + 0.11*sp) * cadence per second, independent of stride length. Stance is the run's 38 %.
   Restoring that coupling makes maxDrift() large. */
function legacyDrift(sp) {
  const S = 0.24 * 0.57;                 // run-cycle along (heights) × the walk-speed scale sc at ~1.3 m/s
  const H = 1.85;
  const phaseRate = 0.9 + 0.11 * sp;     // strides per second, the old Anim rate at cadence 1
  const stance = 0.38;
  let phase = 0, x = 0, hold = null, worst = 0;
  for (let t = 0; t < 4; t += DT) {
    phase = (phase + DT * phaseRate) % 1;
    x += sp * DT;
    if (phase < stance) {
      const u = phase / stance;
      const foot = x + S * (1 - 2 * u) * H;
      if (hold == null) hold = foot;
      else worst = Math.max(worst, Math.abs(foot - hold));
    } else hold = null;
  }
  return worst;
}

function maxDrift(frames, side) {
  let prev = null, worst = 0, seen = 0;
  const holdK = side === "L" ? "lHold" : "rHold";
  const xK = side === "L" ? "lx" : "rx";
  const yK = side === "L" ? "ly" : "ry";
  for (const f of frames) {
    if (f[holdK]) {
      if (prev) {
        worst = Math.max(worst, Math.hypot(f[xK] - prev.x, f[yK] - prev.y));
        seen++;
      }
      prev = { x: f[xK], y: f[yK] };
    } else prev = null;
  }
  return { worst, seen };
}

test("every pro: stance foot does not move, pelvis stays in the cited range, speed = stride × cadence", () => {
  assert.equal(H.ids.length, 22);
  for (const id of H.ids) {
    const h = SEG.heightOf(id);
    for (const mode of ["normal", "fast"]) {
      const { st, frames } = walk(h, mode, 3);
      for (const side of ["L", "R"]) {
        const d = maxDrift(frames, side);
        assert.ok(d.seen > 20, id + " " + mode + " " + side + " saw " + d.seen + " stance frames");
        assert.ok(d.worst < 1e-9, id + " " + mode + " " + side + " drifted " + d.worst + " m");
      }
      let prevRot = frames[0].rot;
      for (const f of frames) {
        assert.ok(Math.abs(deg(f.rot)) <= ROT_DEG + 1e-6, id + " rot " + deg(f.rot));
        assert.ok(Math.abs(deg(f.obl)) <= OBL_DEG + 1e-6, id + " obl " + deg(f.obl));
        assert.ok(Math.abs(deg(f.sag)) <= SAG_DEG + 1e-6, id + " sag " + deg(f.sag));
        assert.ok(Math.abs(deg(f.rot - prevRot)) < 2, id + " pelvis step " + deg(f.rot - prevRot));   // a take-back snap is tens of degrees
        prevRot = f.rot;
        assert.ok(Math.abs(f.speedUsed - f.stride * f.cadenceUsed) < 1e-9, id + " speed identity");
        if (Math.abs(f.alongL) > 0.03 && f.speedUsed > 0.5) assert.ok(f.armL * f.alongL < 0, id + " left arm");
        if (Math.abs(f.alongR) > 0.03 && f.speedUsed > 0.5) assert.ok(f.armR * f.alongR < 0, id + " right arm");
      }
      const moved = Math.hypot(st.x, st.y);
      assert.ok(Math.abs(moved / 3 - st.speed) < 1e-6, id + " " + mode + " moved " + moved + " want " + st.speed * 3);
      assert.ok(Math.abs(st.speed - st.stride * st.cadence) < 1e-12, id);
    }
  }
});

test("stride and cadence are the Öberg 1993 means scaled by height (Hof 1996)", () => {
  const st = G.make();
  G.seed(st, 0, 0, 1, 0, G.H_REF, "normal");
  assert.ok(Math.abs(st.stride - 2 * G.STEP_N) < 1e-12);
  assert.ok(Math.abs(st.cadence - G.FREQ_N / 2) < 1e-12);
  assert.ok(Math.abs(st.speed - G.STEP_N * G.FREQ_N) < 1e-12);
  G.seed(st, 0, 0, 1, 0, G.H_REF, "fast");
  assert.ok(Math.abs(st.stride - 2 * G.STEP_F) < 1e-12);
  assert.ok(Math.abs(st.cadence - G.FREQ_F / 2) < 1e-12);
  const h = 1.98;
  G.seed(st, 0, 0, 1, 0, h, "normal");
  assert.ok(Math.abs(st.stride - 2 * G.STEP_N * (h / G.H_REF)) < 1e-12);
  assert.ok(Math.abs(st.cadence - (G.FREQ_N / 2) * Math.sqrt(G.H_REF / h)) < 1e-12);
  // drawn yaw of ±5° is ±5°, not the old take-back
  const y = G.toYaw(G.ROT);
  const back = Math.acos(1 - 0.36 * Math.abs(y));
  assert.ok(Math.abs(back - G.ROT) < 1e-9);
});

test("mutant: the old sliding gait drifts, and the old take-back yaw leaves the walking range", () => {
  const old = legacyDrift(1.3);
  assert.ok(old > 0.02, "legacy moonwalk drifted only " + old + " m; the detector can no longer see it");
  const { frames } = walk(1.85, "normal", 3);
  const now = Math.max(maxDrift(frames, "L").worst, maxDrift(frames, "R").worst);
  assert.ok(now < 1e-9);
  // The walk-on used to feed the backward arm swing into drawPlayer's take-back:
  //   twistS = max(0, min(1, -dyR * 2.6)) * 0.8, with a hand 0.11 H behind the body.
  const dyR = -0.11 * 1.85;
  const twist = Math.max(0, Math.min(1, -dyR * 2.6)) * 0.8;
  const spike = Math.acos(1 - 0.36 * twist) * 180 / Math.PI;
  assert.ok(spike > 20, "old take-back was " + spike + "°, expected a spike past 20°");
  assert.ok(spike > ROT_DEG * 2);
  for (const f of frames) assert.ok(Math.abs(deg(f.rot)) <= ROT_DEG + 1e-6);
});

test("apply writes the locked world foot, and advance adds no fields", () => {
  const st = G.make();
  const keys = Object.keys(st).length;
  G.seed(st, 2, -4, 0, 1, 1.91, "normal");
  const A = { feet: [{ dx: 0, dy: 0, lift: 0, sole: 0 }, { dx: 0, dy: 0, lift: 0, sole: 0 }], knees: [{ dx: 1, dy: 1 }, { dx: 1, dy: 1 }], arms: [0, 0], bob: 0, turn: 1, lean: 1 };
  for (let i = 0; i < 200; i++) {
    G.advance(st, DT, 1.91, 2, 50, "normal");
    G.apply(A, st, 1.91, 1, 1);
    const Wd = G.SPRITE_W * 1 * 1.91;
    // R = +1: screen-left (k = 0) is anatomical left
    const ax = st.x + A.feet[0].dx * Wd, ay = st.y + A.feet[0].dy * 1.91;
    assert.ok(Math.hypot(ax - st.lx, ay - st.ly) < 1e-9);
    const bx = st.x + A.feet[1].dx * Wd, by = st.y + A.feet[1].dy * 1.91;
    assert.ok(Math.hypot(bx - st.rx, by - st.ry) < 1e-9);
  }
  assert.equal(Object.keys(st).length, keys);
  assert.equal(A.lean, 0);
  assert.ok(Math.abs(A.obliquity) <= G.OBL + 1e-9);
});

test("entrances: only Nadal and Kyrgios have a sourced variant; everyone else keeps tunnel, court, chair", () => {
  assert.deepEqual(D.BEATS.map(b => b.name), ["tunnel", "emerge", "wave", "bench", "coin_toss", "photo", "first_ball"]);
  const sourced = [], common = [];
  for (const id of H.ids) {
    const e = D.entrance(id);
    if (e.variant === "common") common.push(id);
    else sourced.push(id + ":" + e.variant);
  }
  assert.deepEqual(sourced.sort(), ["kyrgios:shoes-in-hand", "nadal:sprint-baseline"]);
  assert.equal(common.length, 20);
  assert.equal(D.entrance("nadal").paceShot, "F");
  assert.equal(D.entrance("nadal").hopShot, "D");
  assert.equal(D.entrance("kyrgios").shoesShots, "AB");
  assert.equal(D.carry("nadal").wave, "right");
  assert.equal(D.carry("nadal").bags, 2);
  for (const id of ["shelton", "tien"]) assert.equal(D.carry(id).bag, "left", id);
  assert.deepEqual(H.ids.filter(H.lefty).sort(), ["nadal", "shelton", "tien"]);
  assert.throws(() => D.entrance("nobody"));
});
