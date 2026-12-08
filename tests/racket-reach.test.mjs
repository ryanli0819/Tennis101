// node --test tests/racket-reach.test.mjs — Racket Coach, HQ-20261207-001.PM.10. src/racket/reach.js: the racket moved (translation only) into the
// pro's own reach, bodyOf(id) x H. Unit tests (all 22 pros) + the module against the real true-scale rig on the real game page (tests/game-page-rig.mjs).
import { test as nodeTest } from "node:test";
const CHILD = !!process.env.RR_ALLOC_CHILD, test = CHILD ? () => {} : nodeTest;   // child mode (see the r3 allocation tests): run only the allocation loops, no tests
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
// the 20 gallery pros' bodies come from the GalleryPose registry, registered exactly as tests/animation.test.mjs does
const GP = require("../src/body/gallery-pose.js"), GS = require("../src/body/gallery-skeletons.js");
GP._internal.clearRegistry(); GP.registerSkeletons(GS.source, GS.entries);
require("../src/body/stroke-chain.js"); const SC = globalThis.StrokeChain;
const RR = require("../src/racket/reach.js");
const HAND = require("../src/players/handedness.js");
const IDS = ["zverev", "sinner", "alcaraz", "shelton", "medvedev", "cobolli", "fils", "tiafoe", "de-minaur", "jodar", "djokovic", "fritz", "auger-aliassime", "paul",
  "lehecka", "mensik", "davidovich-fokina", "nakashima", "tien", "federer", "nadal", "kyrgios"];
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const add = (a, t) => ({ x: a.x + t.x, y: a.y + t.y, z: a.z + t.z });
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

test("reachOf = 0.995 x (upperArm + forearm + gripFromWrist) x bodyOf(id) x H for all 22 pros; unknown pro / no H throws (no fallback body)", () => {
  for (const id of IDS) { const B = SC.bodyOf(id);
    for (const H of [1.7, 1.94, 2.08]) assert.ok(Math.abs(RR.reachOf(id, H) - 0.995 * (B.upperArm + B.forearm + SC.EST.gripFromWrist) * H) < 1e-12, id); }
  assert.throws(() => RR.reachOf("nobody", 1.9), e => e.code === "NO_BODY" || e.code === "NO_ID");
  assert.throws(() => RR.reachOf("sinner", 0), e => e.code === "NO_H");
  assert.throws(() => RR.fit({ H: 1.9, shoulderR: { x: 0, y: 0, z: 1.5 }, grip: { x: 0, y: 0, z: 1 } }), e => e.code === "NO_ID");
  assert.throws(() => RR.fit({ id: "sinner", H: 1.9, shoulderR: { x: 0, y: 0, z: 1.5 }, grip: { x: 0, y: 0, z: 1 }, free: { x: 0, y: 0, z: 1 } }), e => e.code === "NO_POINT");
  // Zverev (forearm 0.125 H) has a shorter arm per metre of height than Sinner: the per-pro fraction is used, not one shared arm
  assert.ok(RR.reachOf("zverev", 2) < RR.reachOf("sinner", 2));
});

test("fit: a target already in reach is unchanged (t = 0); out of reach it moves by the smallest translation into BOTH hands' reach, 22 pros x 400 random cases", () => {
  const r = rng(10);
  for (const id of IDS) for (let k = 0; k < 400; k++) {
    const H = 1.75 + r() * 0.4, re = RR.reachOf(id, H), sR = { x: 0.2, y: 0, z: 1.5 + r() * 0.2 }, sF = { x: -0.2 + (r() - 0.5) * 0.1, y: (r() - 0.5) * 0.1, z: sR.z + (r() - 0.5) * 0.05 };
    const grip = { x: (r() - 0.3) * 1.6, y: (r() - 0.3) * 1.6, z: 0.2 + r() * 2.2 }, two = r() < 0.6;
    const free = two ? { x: grip.x + (r() - 0.5) * 0.3, y: grip.y + (r() - 0.5) * 0.3, z: grip.z + (r() - 0.5) * 0.3 } : null;
    const F = RR.fit({ id, H, shoulderR: sR, shoulderF: sF, grip, free });
    const inR = d(grip, sR) <= re, inF = !two || d(free, sF) <= re;
    if (inR && inF) { assert.deepEqual(F.t, { x: 0, y: 0, z: 0 }, id + " in reach -> unchanged"); continue; }
    if (!F.feasible) continue;
    assert.ok(d(add(grip, F.t), sR) <= re + 1e-9, `${id} racket hand in reach (${d(add(grip, F.t), sR) - re})`);
    if (two) assert.ok(d(add(free, F.t), sF) <= re + 1e-9, `${id} free hand in reach (${d(add(free, F.t), sF) - re})`);
    const tl = Math.hypot(F.t.x, F.t.y, F.t.z);
    assert.ok(tl >= Math.max(F.shortBefore.racket, F.shortBefore.free) - 1e-9, id + " |t| is at least each hand's own shortfall");
    if (!two) assert.ok(Math.abs(tl - F.shortBefore.racket) < 1e-9, id + " one hand: t is the straight pull toward the shoulder");
  }
});

test("fit: t is the SMALLEST translation (no sampled feasible translation is shorter), and it is only a translation (the racket's direction is the caller's, untouched)", () => {
  const r = rng(77);
  for (let k = 0; k < 150; k++) {
    const id = IDS[k % IDS.length], H = 1.8 + r() * 0.3, re = RR.reachOf(id, H), sR = { x: 0.2, y: 0, z: 1.55 }, sF = { x: -0.2, y: 0, z: 1.55 };
    const grip = { x: (r() - 0.5) * 1.2, y: 0.4 + r() * 0.6, z: 0.4 + r() * 0.6 }, free = { x: grip.x - 0.1, y: grip.y + 0.15, z: grip.z + 0.1 };
    const F = RR.fit({ id, H, shoulderR: sR, shoulderF: sF, grip, free }); if (!F.feasible) continue;
    const tl = Math.hypot(F.t.x, F.t.y, F.t.z);
    for (let s = 0; s < 3000; s++) { const t = { x: (r() - 0.5) * 2 * (tl + 0.05), y: (r() - 0.5) * 2 * (tl + 0.05), z: (r() - 0.5) * 2 * (tl + 0.05) };
      if (d(add(grip, t), sR) <= re && d(add(free, t), sF) <= re) assert.ok(Math.hypot(t.x, t.y, t.z) >= tl - 1e-6, id + " a shorter feasible translation exists"); }
    const keys = Object.keys(F).sort(); assert.deepEqual(keys, ["feasible", "reach", "shortAfter", "shortBefore", "t"], "fit returns a translation, never a new racket direction or face");
  }
});

/* r1: racketPose re-targets its own grips per pro (index.html RACKET TARGETS PER PRO) and guards with fit(), inside racketPose (no second
   SpriteRig.solve). On the real game page, all 22 pros, both ends: the drawn rig's racket arm and the free hand on the racket reach in the
   return stance and the ready pose; the racket is on HANDEDNESS.lefty's side; the reference reach is the code's own number; and with the
   chain weight >= 0.95 (contact) racketPose returns the TABLE's metres bit for bit (positive control: then the old shortfall comes back). */
async function page() {
  const { loadPage } = await import("./game-page-rig.mjs");
  const pg = loadPage({ seed: 7 });
  pg.run(`BodyJoints.use(${readFileSync(new URL("../datasets/anatomy/joints.json", import.meta.url), "utf8")})`);
  pg.run(`globalThis.__s0 = SpriteRig.solve; globalThis.__n = 0; globalThis.__in = null; SpriteRig.solve = function (o) { __n++; __in = { mode: o.free ? o.free.mode : "swing", kind: o.A.kind, fw: o.fw }; return __s0(o); };`);
  const clk = { T: 1000 }; pg.ctx.performance.now = () => clk.T; pg.clk = clk;   // the run cycle's turn / lean easing runs on performance.now (ms)
  return pg;
}
function stand(pg, id, side, receiving, scW) {
  const o = id === "sinner" ? "alcaraz" : "sinner", you = side ? o : id, opp = side ? id : o, i = side;
  pg.run(`startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "${you}", firstServer: 1, opponentId: "${opp}" })`); pg.down("Escape");
  pg.run(`rally = null; ball = null; for (const p of pos) { p.motion = null; p.hitServe = false; p.sc = null; } Object.assign(pos[${i}], { x: 1, y: ${side ? 11 : -11}, vx: 0, vy: 0, air: 0, receiving: ${receiving} });`);
  // r2: racketPose's guard needs drawPlayer's run-cycle frame (RP_A), so with no chain (scW null) the grip is the one drawPlayer got (ago 0)
  return pg.json(`(() => { pos[${i}].sc = ${scW == null ? "null" : `{ w: ${scW} }`}; __n = 0; let g0 = null;
    if (${scW != null}) g0 = racketPose(${i}, pos[${i}]); pos[${i}].sc = null;
    if (${scW == null}) { const keep = racketPose; racketPose = (j, p, ago) => { const r = keep(j, p, ago); if (!ago && !g0) g0 = r; return r; };
      try { drawPlayer(${i}, pos[${i}], swing[${i}]); } finally { racketPose = keep; } }
    const r = ${scW == null} ? SpriteRig.last[${i}] : null;
    return { g: { ...g0.g }, n: __n, short: r ? { r: r.short.racketArm, f: r.short.freeArm } : null, near: PLAYERS[${i}].side === "near", px: pos[${i}].x, py: pos[${i}].y, sx: r ? r.racket.shoulder.x - r.shoulderMid.x : null }; })()`);
}
test("racketPose r1: both hands reach in the return stance and ready (22 pros x both ends), ONE SpriteRig.solve per drawPlayer, racket on HANDEDNESS.lefty's side", async () => {
  const pg = await page();
  const ids = pg.json("ROSTER.map(r => r.id)"); assert.equal(ids.length, 22);
  assert.deepEqual(ids.filter(id => HAND.lefty(id)).sort(), ["nadal", "shelton", "tien"]);
  for (const id of ids) for (const side of [0, 1]) for (const receiving of [true, false]) {
    const s = stand(pg, id, side, receiving, null);
    assert.equal(s.n, 1, `${id}: drawPlayer solves the rig once (the guard runs inside racketPose)`);
    assert.ok(s.short.r <= 1e-6 && s.short.f <= 1e-6, `${id} side ${side} receiving ${receiving}: racket ${s.short.r} free ${s.short.f} m short`);
    const anatRight = (s.near ? 1 : -1) * s.sx > 0; assert.equal(anatRight, !HAND.lefty(id), `${id} racket shoulder side`);
    if (!receiving) { const lat = (s.g.x - s.px) * (s.near ? 1 : -1); assert.equal(lat > 0, !HAND.lefty(id), `${id} ready racket on his racket side`); }
  }
});
test("racketPose r1: at chain weight >= 0.95 every grip is the TABLE's own metres bit for bit (contact unchanged); positive control: the old shortfall is back there", async () => {
  const pg = await page();
  const ids = pg.json("ROSTER.map(r => r.id)");
  for (const id of ids) for (const side of [0, 1]) {
    const s = stand(pg, id, side, false, 0.95), R = s.near ? 1 : -1, RH = R * (HAND.lefty(id) ? -1 : 1);
    assert.deepEqual(s.g, { x: s.px + RH * 0.40, y: s.py + R * 0.18, z: 0.96 }, `${id}: ready grip = W(0.40, 0.18, 0.96) exactly`);
    const t = stand(pg, id, side, true, 1), u = stand(pg, id, side, true, null);
    assert.deepEqual(t.g, { x: t.px + RH * 0.22, y: t.py + R * 0.42, z: 0.8 }, `${id}: return-stance grip = W(0.22, 0.42, 0.8) exactly`);
    assert.notDeepEqual(u.g, t.g, `${id}: with no chain the grip is re-targeted (the fade is live)`);
  }
  // positive control: the table's metres, drawn on the rig, leave the arm short (what r1 fixes)
  stand(pg, "zverev", 0, true, null);
  const z = pg.json(`(() => { const i = 0; const keep = racketPose; racketPose = (j, p, a) => { p.sc = { w: 1 }; const r = keep(j, p, a); p.sc = null; return r; };
    try { drawPlayer(i, pos[i], swing[i]); } finally { racketPose = keep; } const r = SpriteRig.last[i]; if (r.id !== "zverev") throw new Error(r.id); return Math.max(r.short.racketArm, r.short.freeArm); })()`);
  assert.ok(z > 0.1, "positive control: table metres on the true-scale rig are out of reach (" + z + ")");
});
test("RP_REF: the reference reach 0.9447 m is the old sprite's longest held reach (free shoulder -> return-stance throat at H 1.88), recomputed from the code's numbers", async () => {
  const pg = await page();
  const r = pg.json(`(() => ({ ...RP_REF, handle: RACKET.handle }))()`);
  const H = r.H, S = { x: -r.shoulderX * H, y: 0, z: r.shoulderZ * H }, u0 = [0.12, 0.62, 0.78], ul = Math.hypot(...u0), t = r.handle + 0.06;
  const th = { x: 0.22 + u0[0] / ul * t, y: 0.42 + u0[1] / ul * t, z: 0.8 + u0[2] / ul * t };
  const dRef = Math.hypot(th.x - S.x, th.y - S.y, th.z - S.z);
  assert.ok(Math.abs(dRef - r.reach) < 5e-4, `reference reach ${r.reach} vs recomputed ${dRef.toFixed(4)}`);
  // and it IS the longest: the ready throat, the return-stance and ready grips (racket shoulder) are all shorter
  const SR = { x: r.shoulderX * H, y: 0, z: r.shoulderZ * H }, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const ru = [0.34, 0.30, 0.89], rl = Math.hypot(...ru), rth = { x: 0.40 + ru[0] / rl * t, y: 0.18 + ru[1] / rl * t, z: 0.96 + ru[2] / rl * t };
  for (const q of [d(rth, S), d({ x: 0.22, y: 0.42, z: 0.8 }, SR), d({ x: 0.40, y: 0.18, z: 0.96 }, SR)]) assert.ok(q < dRef, q + " < " + dRef);
});
test("racketPose r1: the per-pro re-target fixes the cause, the guard only trims (|t| <= 0.03 m in ready and the return stance, 22 pros x both ends); the return-stance throat sits at exactly his reach from his free shoulder", async () => {
  const pg = await page();
  pg.run(`globalThis.__f0 = RacketReach.fitInto; globalThis.__t = []; RacketReach.fitInto = function (o, tOut) { const r = __f0(o, tOut); __t.push(Math.hypot(r.x, r.y, r.z)); return r; };   // the game calls fitInto (r3: allocation-free); spy on it`);
  const ids = pg.json("ROSTER.map(r => r.id)");
  for (const id of ids) for (const side of [0, 1]) for (const receiving of [true, false]) {
    stand(pg, id, side, receiving, null);
    const q = pg.json(`(() => { const i = ${side}, p = pos[i]; __t = []; const S = racketPoseScale(i, p, 0); const o = racketPose(i, p); const t = __t.slice();
      const R = PLAYERS[i].side === "near" ? 1 : -1, RH = R * handSign(PLAYERS[i]), th = RACKET.handle + 0.06;
      const thr = { x: (o.g.x + o.u.x * th - p.x) * RH, y: (o.g.y + o.u.y * th - p.y) * R, z: o.g.z + o.u.z * th };
      return { t, k: S.k, e: S.e, d: Math.hypot(thr.x + S.sx, thr.y, thr.z - S.sz) }; })()`);
    assert.equal(q.e, 1, `${id}: no chain, the re-target is fully on`);
    assert.ok(q.t.length === 1 && q.t[0] <= 0.03, `${id} side ${side} receiving ${receiving}: guard moved the grip ${q.t} m (the re-target should do the work)`);
    // the reference throat distance is 0.944702 m exactly (test RP_REF); RP_REF.reach rounds it to 0.9447, so allow 3e-6 m (2e-6 relative)
    if (receiving) assert.ok(Math.abs(q.d - q.k * 0.9447) <= q.t[0] + 3e-6 && q.d <= q.k * 0.9447 + 3e-6, `${id}: throat ${q.d} from his free shoulder = k x 0.9447 = ${q.k * 0.9447} (less the guard's trim ${q.t[0]})`);
  }
});

/* r2: HELD racket poses while RUNNING. The game's moveBody with the input held (60 Hz, performance.now advancing 1000/60 ms so the run
   cycle's turn and lean ease as in the game), receiving (return stance pose) and not (ready pose), 8 directions, then a hard reversal. */
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]];
function runHeld(pg, id, side, receiving, dir, frames, each) {
  const o = id === "sinner" ? "alcaraz" : "sinner", you = side ? o : id, opp = side ? id : o, i = side, sg = side ? -1 : 1, [ix, iy0] = dir, iy = iy0 * sg;
  pg.run(`startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "${you}", firstServer: 1, opponentId: "${opp}" })`); pg.down("Escape");
  pg.run(`rally = null; ball = null; for (const p of pos) { p.motion = null; p.hitServe = false; p.sc = null; }
    Object.assign(pos[${i}], { x: ${-ix * 5.5}, y: ${sg * (iy0 > 0 ? -15 : iy0 < 0 ? -3 : -11)}, vx: 0, vy: 0, air: 0, slide: 0, plant: 0, slideCD: 0, slideRec: 0, dash: 0, boost: 0, stam: pos[${i}].cap || 100, receiving: ${receiving} }); pos[${i}]._still = null;`);
  for (let f = 0; f < frames; f++) {
    pg.clk.T += 1000 / 60; const ux = f < 90 ? ix : -ix, uy = f < 90 ? iy : -iy;
    each(pg.json(`(() => { moveBody(${i}, ${ux}, ${uy}, 1 / 60); pos[${i}].receiving = ${receiving}; clock += 1 / 60; __n = 0; drawPlayer(${i}, pos[${i}], swing[${i}]);
      const r = SpriteRig.last[${i}], p = pos[${i}]; return { n: __n, sp: Math.hypot(p.vx, p.vy), r: r.short.racketArm, f: r.short.freeArm, ...__in,
        rS: { ...r.racket.shoulder }, fS: { ...r.free.shoulder }, est: RP_SH && { R: { ...RP_SH.R }, F: { ...RP_SH.F } } }; })()`), f);
  }
}
test("racketPose r2: held poses while RUNNING (moveBody, run held, 3.4-5.5 m/s and every other speed; receiving and ready; 22 pros x both ends x 8 directions + reversal): the racket arm and the free hand ON the racket reach; one SpriteRig.solve", async () => {
  const pg = await page();
  const ids = pg.json("ROSTER.map(r => r.id)"); let band = 0, worst = { r: 0, f: 0 };
  for (const id of ids) for (const side of [0, 1]) for (const receiving of [true, false]) for (const dir of DIRS)
    runHeld(pg, id, side, receiving, dir, 110, (s, f) => {
      assert.equal(s.n, 1, "one solve per drawPlayer");
      if (s.sp >= 3.4 && s.sp <= 5.5) band++;
      worst.r = Math.max(worst.r, s.r); if (s.mode !== "swing") worst.f = Math.max(worst.f, s.f);
      assert.ok(s.r <= 1e-6, `${id} side ${side} receiving ${receiving} dir ${dir} f${f} ${s.kind} ${s.sp.toFixed(2)} m/s: racket arm ${s.r} m short`);
      if (s.mode !== "swing") assert.ok(s.f <= 1e-6, `${id} side ${side} receiving ${receiving} dir ${dir} f${f} ${s.kind} ${s.sp.toFixed(2)} m/s: free hand on the racket (${s.mode}) ${s.f} m short`);
    });
  assert.ok(band > 5000, "the sweep really runs at 3.4-5.5 m/s (" + band + " frames)");
});
test("racketPose r2: the guard's shoulders ARE the rig's (RacketReach.spriteShoulders = SpriteRig.last shoulders to 1e-9 m on every no-chain running frame), and a static-shoulder guard leaves the running return stance short (positive control)", async () => {
  const pg = await page();
  let n = 0;
  for (const id of ["zverev", "fils", "shelton", "nadal", "tien", "de-minaur"]) for (const side of [0, 1]) for (const receiving of [true, false]) for (const dir of DIRS)
    runHeld(pg, id, side, receiving, dir, 100, (s, f) => {
      if (s.fw > 0 || !s.est) return; n++;
      for (const [a, b, w] of [[s.est.R, s.rS, "racket"], [s.est.F, s.fS, "free"]]) assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-9, `${id} ${w} shoulder: estimate vs rig ${JSON.stringify(a)} ${JSON.stringify(b)} (f${f} ${s.kind})`);
    });
  assert.ok(n > 4000, "frames compared " + n);
  // positive control: shoulders frozen square and upright (r1's guard) -> the side-running return stance is short again
  pg.run(`globalThis.__ss0 = RacketReach.spriteShoulders; RacketReach.spriteShoulders = (o, out) => { const B = StrokeChain.bodyOf(o.id), sx = 0.15 * o.build * o.H, sz = B.shoulderZ * o.H;
    out.R.x = o.x + o.RH * sx; out.R.y = o.y; out.R.z = sz; out.F.x = o.x - o.RH * sx; out.F.y = o.y; out.F.z = sz; return out; };`);
  let worst = 0; try { runHeld(pg, "zverev", 0, true, [1, 0], 90, s => { worst = Math.max(worst, s.r, s.mode !== "swing" ? s.f : 0); }); }
  finally { pg.run(`RacketReach.spriteShoulders = __ss0;`); }
  assert.ok(worst > 0.05, "positive control: static shoulders leave Zverev's side-running return stance short (" + worst + ")");
});
test("racketPose r2: no RacketReach -> racketPose THROWS (no silent unguarded fallback), with and without the chain", async () => {
  const pg = await page();
  stand(pg, "zverev", 0, true, null);
  for (const w of ["null", "{ w: 1 }"]) {
    const r = pg.json(`(() => { const keep = window.RacketReach; delete window.RacketReach; pos[0].sc = ${w}; try { racketPose(0, pos[0]); return "no throw"; } catch (e) { return String(e.message); } finally { window.RacketReach = keep; pos[0].sc = null; } })()`);
    assert.match(r, /RacketReach/, "sc " + w + ": " + r);
  }
  const ok = pg.json(`(() => { try { drawPlayer(0, pos[0], swing[0]); return "ok"; } catch (e) { return String(e.message); } })()`);
  assert.equal(ok, "ok", "restored: draws again");
});

/* ---------------------------------------------------------------- r3: zero new per-frame allocations (Kyle's publish bar)
   The guard's own source (the block of index.html from RP_E to racketPose: racketPoseScale, rpW, rpWt, rpGuard) is cut out of the page and run in THIS realm with
   the real RacketReach / StrokeChain / SpriteRig, because a node vm page is a different JIT regime (Math.* and Number.isFinite box their doubles there); the
   no-GC style is the Engineer's (tests/gallery-skeletons.test.mjs): PerformanceObserver 'gc' entries over 300k calls, a positive control that must see GC. */
import { PerformanceObserver } from "node:perf_hooks";
import v8 from "node:v8";
import vm from "node:vm";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
require("../src/body/sprite-rig.js");
const INDEX = readFileSync(new URL("../index.html", import.meta.url), "utf8");
function guardKit() {
  const a = INDEX.indexOf("const RP_E = [1, 1];"), b = INDEX.indexOf("function racketPose(i, p, ago = 0) {");
  assert.ok(a > 0 && b > a, "the guard block is where the test expects it");
  const num = re => +new RegExp(re).exec(INDEX)[1];
  const refs = { H: 1.88, shoulderX: 0.15, shoulderZ: 0.81, reach: 0.9447 }, fade = { lo: 0.5, hi: 0.95 };
  assert.match(INDEX, /const RP_REF = Object\.freeze\(\{ H: 1\.88, shoulderX: 0\.15, shoulderZ: 0\.81, reach: 0\.9447 \}\)/); assert.match(INDEX, /const RP_FADE = Object\.freeze\(\{ lo: 0\.5, hi: 0\.95 \}\)/);
  const HC = num(/const HEIGHT_CONTRAST = ([0-9.]+);/.source), RACKET = { handle: num(/const RACKET = \{ len: [0-9.]+, handle: ([0-9.]+),/.source) };
  const clamp = (v, lo, hi) => Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), v));
  const visHeight = P => 1.88 + (P.heightM - 1.88) * HC, buildWidth = P => clamp(Math.pow((P.weightKg || 80) / (P.heightM * P.heightM) / 22.5, 0.8), 0.86, 1.12);
  const PLAYERS = [{ id: "zverev", heightM: 1.98, weightKg: 90, side: "near" }, { id: "fils", heightM: 1.85, weightKg: 78, side: "far" }];
  const mk = new Function("RacketReach", "StrokeChain", "PLAYERS", "RACKET", "RP_REF", "RP_FADE", "visHeight", "buildWidth",
    INDEX.slice(a, b) + "\n;return { RP_SCL, RP_A, RP_E, racketPoseScale, rpW, rpWt, rpGuard, setI: v => { RP_I = v; } };");
  return mk(RR, SC, PLAYERS, RACKET, refs, fade, visHeight, buildWidth);
}
const ACC = new Float64Array(1);                                   // checksums go to a typed array: a `let s += double` in a hot loop boxes a HeapNumber per iteration (MEASURED), which would be the test's own garbage
const gcEvents = async fn => { let n = 0; const ob = new PerformanceObserver(l => { n += l.getEntries().length; }); ob.observe({ entryTypes: ["gc"] }); fn(); await new Promise(r => setTimeout(r, 60)); n += ob.takeRecords().length; ob.disconnect(); return n; };
const feet = [{ dx: 0.12, dy: 0.18, lift: 0.06 }, { dx: -0.1, dy: -0.2, lift: 0 }];
const A_READY = { kind: "idle", lean: 0.02, crouch: 0.03, bob: 0.005, bend: 0.01, turn: 0.1, feet: [{ dx: 0.08, dy: 0, lift: 0 }, { dx: -0.08, dy: 0, lift: 0 }] };
const A_RUN = { kind: "run", lean: 0.16, crouch: 0.05, bob: 0.02, bend: 0.06, turn: 0.55, feet };
async function allocChild() {
  const K = guardKit(), p = { x: 1, y: -11, air: 0, sc: null }, o = { g: { x: 0, y: 0, z: 0 }, u: { x: 0.34, y: 0.3, z: 0.89 }, n: { x: 0, y: 0, z: 1 }, twoHands: false, throat: false, crouch: 0.02, tilt: 0.03 };
  K.setI(0);
  let moved = 0;
  const run = (n, A, g0, two, throat) => { K.RP_A[0] = A; o.twoHands = two; o.throat = throat;
    for (let i = 0; i < n; i++) { K.racketPoseScale(0, p, 0); o.g.x = g0.x + (i & 3) * 0.01; o.g.y = g0.y; o.g.z = g0.z; K.rpGuard(o, p, 1, 1); ACC[0] += o.g.x; if ((i & 1023) === 0 && (o.g.x !== g0.x + (i & 3) * 0.01 || o.g.y !== g0.y || o.g.z !== g0.z)) moved++; }
    return ACC[0]; };
  const ready = { x: 1.05, y: -10.4, z: 1.2 }, wide = { x: -0.5, y: -9.3, z: 1.0 }, far = { x: 0.9, y: -10.2, z: 1.5 };
  const all = n => { run(n, A_READY, ready, true, false); run(n, A_RUN, wide, false, false); run(n, A_RUN, far, true, false); run(n, A_READY, far, false, true); };
  all(60000);                                                        // warm: compile, shapes
  const settle = async () => { v8.setFlagsFromString("--expose-gc"); const gc = vm.runInNewContext("gc"); gc(); gc(); await new Promise(r => setTimeout(r, 150)); };   // the Engineer's receiver-hold.test.mjs way to a clean heap
  let guardEvents = Infinity; for (let k = 0; k < 5 && guardEvents > 0; k++) { await settle(); guardEvents = Math.min(guardEvents, await gcEvents(() => all(75000))); }      // 4 x 75k = 300k calls
  const bytes = 4 * 3 * 1024 * 1024 * 4;                             // positive control: 48 MiB of garbage = 16 x one 1 MiB semi-space, 4 x the whole young generation (3 semi-spaces)
  await settle();
  const guardControl = await gcEvents(() => { let s = 0; const keep = []; for (let i = 0; i < bytes / 48; i++) { const v = [i, i + 1, i + 2, i + 3]; s += v[1]; if ((i & 65535) === 0) keep.push(v); } return s; });
  // fitInto + spriteShoulders alone
  const fo = { id: "zverev", H: 1.95, shoulderR: { x: 0.2, y: 0, z: 1.5 }, shoulderF: { x: -0.2, y: 0, z: 1.5 }, grip: { x: 0.2, y: 0.9, z: 1.2 }, hasFree: true, free: { x: 0.3, y: 1.0, z: 1.3 } }, t = { x: 0, y: 0, z: 0 };
  const so = { id: "zverev", H: 1.95, build: 1, x: 1, y: -11, R: 1, RH: 1, A: A_RUN, crouchX: 0.02, tilt: 0.02, yawT: 0.5, yawH: 0.5, hop: 0 }, out = { R: { x: 0, y: 0, z: 0 }, F: { x: 0, y: 0, z: 0 } };
  const work = n => { for (let i = 0; i < n; i++) { fo.grip.x = 0.2 + (i & 7) * 0.05; fo.hasFree = (i & 1) === 0; so.yawT = so.yawH = ((i & 15) - 8) / 8; so.x = 1 + (i & 3); RR.fitInto(fo, t); RR.spriteShoulders(so, out); ACC[0] += t.x + out.R.x; } return ACC[0]; };
  work(60000);
  const settle2 = async () => { v8.setFlagsFromString("--expose-gc"); const gc = vm.runInNewContext("gc"); gc(); gc(); await new Promise(r => setTimeout(r, 150)); };
  let reachEvents = Infinity; for (let k = 0; k < 5 && reachEvents > 0; k++) { await settle2(); reachEvents = Math.min(reachEvents, await gcEvents(() => work(300000))); }
  return { guardEvents, guardControl, moved, calls: 300000, reachEvents, semiMiB: 1 };
}
if (CHILD) { const r = await allocChild(); console.log("RR_ALLOC_RESULT " + JSON.stringify(r)); process.exit(0); }
// the parent runs the loops in a child node with a 1 MiB semi-space (--max-semi-space-size=1): a leak of even 40 bytes per call (12 MB in 300k calls) must cost >= 10 scavenges, in whatever state the heap of this test process is in
// V8 concurrent JIT/OSR race inflates GC counts in the test loop (MEASURED 1–5% flake); single-threaded pins it. Not a product-code allowance.
let childRun; const child = () => childRun ??= (() => { const r = spawnSync(process.execPath, ["--single-threaded", "--min-semi-space-size=1", "--max-semi-space-size=1", "--expose-gc", fileURLToPath(import.meta.url)], { env: { ...process.env, RR_ALLOC_CHILD: "1", NODE_OPTIONS: "" }, encoding: "utf8", timeout: 240000 });
  const m = /RR_ALLOC_RESULT (.*)/.exec(r.stdout || ""); assert.ok(m, "allocation child failed: " + (r.stderr || "").slice(-600) + " " + (r.stdout || "").slice(-300)); return JSON.parse(m[1]); })();
test("racketPose r3: the guard allocates nothing per call: no GC event over 300k guarded calls in ready and in side-running (one hand and two), 1 MiB semi-space child, positive control allocates and sees GC", () => {
  const r = child();
  assert.ok(r.moved > 10, "the guard is really active in the loop (it moved the grip in " + r.moved + " sampled calls), so the test exercises the fit path");
  assert.ok(r.guardControl >= 8, "positive control: 48 MiB of garbage saw " + r.guardControl + " GC events");
  assert.equal(r.guardEvents, 0, "GC events during 300k guarded calls");
});
test("racketPose r3: RacketReach.fitInto and spriteShoulders allocate nothing either (300k calls, no GC event, 1 MiB semi-space child), fit() is the allocating wrapper with the same numbers, and the sprite-shoulder yaw maths equals SpriteRig.yawAngle's", () => {
  assert.equal(child().reachEvents, 0, "GC events during 300k fitInto + spriteShoulders calls");
  const SR = globalThis.SpriteRig, r = rng(5);
  // (a) fit() = fitInto() + the scalars: same t, shortBefore / shortAfter / feasible / reach
  for (let k = 0; k < 300; k++) { const id = IDS[k % IDS.length], H = 1.75 + r() * 0.4, two = r() < 0.5;
    const o = { id, H, shoulderR: { x: 0.2, y: 0, z: 1.5 }, shoulderF: { x: -0.2, y: 0, z: 1.5 }, grip: { x: (r() - 0.3) * 1.6, y: (r() - 0.3) * 1.6, z: 0.4 + r() * 1.6 }, hasFree: two, free: { x: r() * 1.2, y: r() * 1.2, z: 0.4 + r() * 1.6 } };
    const F = RR.fit({ ...o, free: two ? o.free : null, hasFree: undefined }), t = RR.fitInto(o, { x: 9, y: 9, z: 9 }), L = RR.last;
    assert.deepEqual([t.x, t.y, t.z], [F.t.x, F.t.y, F.t.z]); assert.equal(L.sbRacket, F.shortBefore.racket); assert.equal(L.sbFree, F.shortBefore.free); assert.equal(L.saRacket, F.shortAfter.racket); assert.equal(L.saFree, F.shortAfter.free); assert.equal(L.feasible, F.feasible);
  }
  // (b) yaw: sprite shoulders from the r2 formula (SR.yawAngle, Math.hypot / min / max / sin / cos) vs the allocation-free r3 code, 4000 random states incl. yaw 0 and +-1
  const ref = (o, out) => { const B = SC.bodyOf(o.id), H = o.H, A = o.A, R = o.R, RH = o.RH, Wd = SR.SPRITE_W * o.build * H, lean = A.lean || 0, thigh = B.thigh * H, shank = B.shank * H, trunk = B.trunk * H, ankZ = B.ankleZ * H;
    const aT = SR.yawAngle(o.yawT || 0), aH = SR.yawAngle(o.yawH || 0), fT = { x: Math.sin(aT), y: R * Math.cos(aT), z: 0 }, eT = { x: Math.cos(aT), y: -R * Math.sin(aT), z: 0 }, eH = { x: Math.cos(aH), y: -R * Math.sin(aH), z: 0 };
    let pz = B.hipZ * H - ((A.crouch || 0) + (o.crouchX || 0) - (A.bob || 0)) * H;
    for (let k = 0; k < 2; k++) { const f = A.feet[k], ax = o.x + f.dx * Wd + 0.1 * lean * H, ay = o.y + (f.dy || 0) * H, az = ankZ + (f.lift || 0) * H, sg = (k ? 1 : -1) * SR.HIP_HALF * Wd, Lm = (thigh + shank) * 0.995, dxy = Math.hypot(o.x + 0.3 * lean * H + eH.x * sg - ax, o.y + eH.y * sg - ay); if (dxy < Lm) pz = Math.min(pz, az + Math.sqrt(Lm * Lm - dxy * dxy)); }
    const ct = Math.max(0.3, Math.min(1, (trunk - (A.bend || 0) * H) / trunk)), st = Math.sqrt(1 - ct * ct), lk = 0.7 * lean * H / trunk;
    let sx = eT.x * lk + fT.x * st, sy = eT.y * lk + fT.y * st + 0, sz = ct + 0; sx += 0; const sl = Math.hypot(sx, sy, sz); if (sl > 1e-9) { sx /= sl; sy /= sl; sz /= sl; } else { sx = 0; sy = 0; sz = 1; }
    const mx = o.x + 0.3 * lean * H + sx * trunk, my = o.y + sy * trunk, mz = pz + sz * trunk, de = eT.x * sx + eT.y * sy; let ex = eT.x - sx * de, ey = eT.y - sy * de, ez = -sz * de; const el = Math.hypot(ex, ey, ez);
    if (el > 1e-9) { ex /= el; ey /= el; ez /= el; } else { ex = eT.x; ey = eT.y; ez = eT.z; }
    const hs = SR.SHOULDER_HALF * Wd, tilt = (o.tilt || 0) * H, hop = o.hop || 0;
    out.R = { x: mx + ex * RH * hs, y: my + ey * RH * hs, z: mz + ez * RH * hs - tilt + hop }; out.F = { x: mx - ex * RH * hs, y: my - ey * RH * hs, z: mz - ez * RH * hs + tilt + hop }; return out; };
  let worst = 0;
  for (let k = 0; k < 4000; k++) { const R = r() < 0.5 ? 1 : -1, y = k % 7 === 0 ? 0 : k % 11 === 0 ? (r() < 0.5 ? 1 : -1) : (r() - 0.5) * 2;
    const o = { id: IDS[k % IDS.length], H: 1.7 + r() * 0.5, build: 0.86 + r() * 0.26, x: r() * 4 - 2, y: -11 + r(), R, RH: r() < 0.5 ? 1 : -1, crouchX: r() * 0.1, tilt: (r() - 0.5) * 0.1, yawT: y, yawH: k % 5 === 0 ? 0 : y * 0.8, hop: r() < 0.2 ? 0.1 : 0,
      A: { lean: (r() - 0.3) * 0.3, crouch: r() * 0.08, bob: r() * 0.03, bend: r() * 0.1, feet: [{ dx: r() * 0.3 - 0.15, dy: r() * 0.4 - 0.2, lift: r() * 0.1 }, { dx: r() * 0.3 - 0.15, dy: r() * 0.4 - 0.2, lift: 0 }] } };
    const a = RR.spriteShoulders(o, { R: { x: 0, y: 0, z: 0 }, F: { x: 0, y: 0, z: 0 } }), b = ref(o, {});
    for (const w of ["R", "F"]) worst = Math.max(worst, Math.hypot(a[w].x - b[w].x, a[w].y - b[w].y, a[w].z - b[w].z));
  }
  assert.ok(worst < 1e-9, "spriteShoulders (r3, no Math.* in the hot path) vs the r2 formula: worst " + worst + " m");
});
