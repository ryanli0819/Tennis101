// Shot routes (HQ-20261129-003.GP.2, Ball Physicist): routesFor / shotToTarget contract, drop-out rules, mirroring,
// landing spread, and Kyle's checks (a) late-rule margin, (c) the 12.9° vs 12.4° lane gap. Pure module + planShot via vm.
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { createRequire } from "node:module";
const R = createRequire(import.meta.url)("../src/ball/routes.js");
const { COURT } = R, D = Math.PI / 180;
createRequire(import.meta.url)("../src/court/line-calls.js");   // sets globalThis.LineCalls
const LC = globalThis.LineCalls;
const mulberry = seed => () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SIN = R.jointHeights("sinner", 1.91);   // population ratios (026796f): shoulder 1.562 m, knee 0.544 m
const envFor = (hitter, extra = {}) => ({ F: hitter === 0 ? 1 : -1, reach: 1.53, shoulderH: SIN.shoulderH, kneeH: SIN.kneeH, camSign: 1, ...extra });
const base = (o = {}) => ({ hitter: 0, side: "fh", contactH: 1.0, contactOffset: R.O0.fh, balance: 1, handed: "R", skill: 12,
                             from: { x: 0, y: -COURT.L }, contactLat: 0.355, inDir: { x: 0, y: -1 }, slice: false, ...o });
const hard = r => !!r && r.tough && r.risk === 2;   // Ryan, Dec 18: a side is never dropped, only harder
const lanes = rs => Object.fromEntries(rs.map(r => [r.lane, r]));

test("1 contract + ONE margin rule over the grid", () => {
  let n = 0;
  for (const side of ["fh", "bh"]) for (const handed of ["R", "L"]) for (const hitter of [0, 1])
  for (const off of [-0.6, -0.2, 0.15, 0.3, 0.8]) for (const h of [0.3, 1.0, 1.8]) for (const balance of [0.2, 1])
  for (const skill of [1, 5, 10, 12, 15, 20]) for (const fx of [-3, 0, 3]) for (const fy of [11.885, 9]) for (const slice of [false, true]) {
    const F = hitter === 0 ? 1 : -1;
    const ctx = base({ hitter, side, handed, contactOffset: off, contactH: h, balance, skill, from: { x: fx, y: -F * fy }, inDir: { x: 0, y: -F }, slice });
    const rs = R.routesFor(ctx, envFor(hitter)); n++;
    assert.ok(rs.length >= 3 && rs.length <= 4 && ["left", "center", "right"].every(d => rs.some(r => r.dir === d)), `left, center and right, 3–4 routes, got ${rs.length}`);
    assert.equal(new Set(rs.map(r => r.id)).size, rs.length, "unique ids");
    const order = rs.map(r => ["left", "center", "right"].indexOf(r.dir) * 2 + (r.id.endsWith("short") ? 1 : 0));
    assert.deepEqual(order, [...order].sort((a, b) => a - b), "sorted left→center→right, then deep→short");
    for (const r of rs) {
      assert.ok(Math.abs(r.target.x) <= COURT.SGL - 0.70 + 1e-9, "side margin ≥ 0.70 m");
      assert.ok(Math.abs(r.target.y) >= 3.0 && Math.abs(r.target.y) <= COURT.L - 2.50 + 1e-9, "3.0 ≤ |y| ≤ L − 2.50");
      assert.equal(Math.sign(r.target.y), F, "on the receiver's half");
      assert.ok([0, 1, 2].includes(r.risk)); assert.ok(["drive", "slice"].includes(r.type));
      assert.equal(r.dir, R.dirOf(r.target.x, 1), "dir = screen sign rule");
      assert.equal(r.id, `${r.dir}-${Math.abs(r.target.y) >= 7 ? "deep" : "short"}`);
      if (!slice && (r.lane === "pull" || r.lane === "push")) assert.ok(Math.abs(Math.abs(r.target.x) - R.cornerX(skill)) < 1e-9, "corner = clamp(2.9 + aimBonus)");
      if (r.lane === "short") assert.equal(Math.abs(r.target.x), 3.2, "pull-short fixed at 3.2 (no aimBonus)");
    }
  }
  assert.ok(n > 10000);
  assert.equal(R.cornerX(1), 2.45); assert.equal(R.cornerX(10), 2.9); assert.ok(Math.abs(R.cornerX(20) - 3.4) < 1e-12);
});

test("2 drop-outs: the angle rule at Control 1/10/20, plus height, skill and balance rows", () => {
  for (const skill of [1, 10, 20]) {
    const from = { x: 0, y: -COURT.L }, g = R.gaps(from, R.cornerX(skill), 1, 1);
    const at = psi => base({ skill: Math.max(skill, 12) === skill ? skill : skill, contactOffset: R.O0.fh - R.R_SWING.value * psi * D });
    const ctxPsi = psi => ({ ...at(psi), skill });
    assert.ok(hard(lanes(R.routesFor(ctxPsi(g.gPull + 0.01), envFor(0))).pull), `c${skill}: ψ just above gPull drops pull`);
    const just = lanes(R.routesFor(ctxPsi(g.gPull - 0.01), envFor(0))).pull;
    assert.ok(just && just.risk === 2, `c${skill}: ψ just below gPull keeps pull at risk +1`);
    assert.equal(lanes(R.routesFor(ctxPsi(g.gPull / 2 - 0.01), envFor(0))).pull.risk, 1, `c${skill}: ψ ≤ g/2 keeps base risk`);
    assert.ok(hard(lanes(R.routesFor(ctxPsi(-(g.gPush + 0.01)), envFor(0))).push), `c${skill}: early beyond gPush drops push`);
    assert.equal(lanes(R.routesFor(ctxPsi(-(g.gPush - 0.01)), envFor(0))).push.risk, 2);
  }
  const L5 = { 1: 6.69, 10: 7.91, 20: 9.25 };   // design L5 MEASURED: atan(corner / 20.885) from the baseline centre
  for (const c of [1, 10, 20]) assert.ok(Math.abs(R.gaps({ x: 0, y: -COURT.L }, R.cornerX(c), 1, 1).gPull - L5[c]) < 0.01);
  assert.ok(!lanes(R.routesFor(base({ skill: 11 }), envFor(0))).short, "skill < 12: no short angle");
  const low = lanes(R.routesFor(base({ contactH: 0.4 }), envFor(0))); assert.ok(hard(low.push) && !low.short, "low: no push, no short");
  const high = lanes(R.routesFor(base({ contactH: 1.6 }), envFor(0))); assert.ok(!high.short && high.push.risk === 2, "high: no short, push +1");
  const off = R.routesFor(base({ balance: 0.3 }), envFor(0)), ol = lanes(off);
  assert.ok(ol.defend && hard(ol.push) && !ol.short && !ol.middle, "off-balance: defend, no push/short");
  assert.equal(ol.defend.id, "center-deep"); assert.equal(ol.defend.label, "DEFEND"); assert.equal(Math.abs(ol.defend.target.y), 8.5);
  const both = R.routesFor(base({ contactH: 0.4, contactOffset: R.O0.fh - 0.4 }), envFor(0));   // late AND low: never fewer than two
  assert.ok(both.length >= 2);
  assert.equal(R.defaultRoute(R.routesFor(base(), envFor(0))).id, "center-deep", "Kyle: default = center, lowest risk");
  assert.equal(R.defaultRoute([{ id: "left-deep", dir: "left", risk: 1 }, { id: "right-deep", dir: "right", risk: 1 }]).id, "left-deep", "no center: lowest risk, then list order");
});

test("(a) Kyle: late rule at its 0.44° margin (c20, from y = −9.0) and where it fails nearer the net", () => {
  const psi30r2 = 0.30 / 1.53 / D, psi30 = 0.30 / R.R_SWING.value / D;   // 30 cm late: 11.23° at r2's reach radius, 16.22° at RD's 1.06 m
  const g9 = R.gaps({ x: -1.5, y: -9.0 }, R.cornerX(20), 1, 1).gPull;
  assert.ok(Math.abs(g9 - 10.79) < 0.01, `gPull c20 from (−1.5, −9.0) = ${g9}`);
  assert.ok(Math.abs(psi30r2 - g9 - 0.44) < 0.01, "margin 0.44° at r2's radius");
  const ctx = (fy, R_) => base({ skill: 20, from: { x: -1.5, y: fy }, contactOffset: R.O0.fh - 0.30 });
  assert.ok(hard(lanes(R.routesFor(ctx(-9.0), envFor(0, { rSwing: 1.53 }))).pull), "r2 radius: 30 cm late drops pull at −9.0 (by 0.44°)");
  const g6 = R.gaps({ x: -1.5, y: -6.0 }, R.cornerX(20), 1, 1).gPull;
  assert.ok(lanes(R.routesFor(ctx(-6.0), envFor(0, { rSwing: 1.53 }))).pull, "r2 radius: FAILS nearer the net (gPull 12.93° > 11.23°): pull survives 30 cm late");
  assert.ok(psi30 > g6 && hard(lanes(R.routesFor(ctx(-6.0), envFor(0))).pull), "RD radius 1.06 m: 16.22° > 12.93°, pull drops");
});

test("(c) Kyle: 12.9° vs 12.4° at c20 from (−1.5, −6.0) — both are right, for different corners", () => {
  // ss frame (+ = stroke side). Middle (0, 9.0); pull corner (−3.40, 9.0); push corner (+3.40, 9.0); dy = 9.0 − (−6.0) = 15.0
  const aMid = Math.atan(1.5 / 15) / D;                // +5.71° (the middle is 1.5 m toward ss from x = −1.5)
  const aPull = -Math.atan(1.9 / 15) / D;              // −7.22° (the pull corner −3.40 is 1.9 m away from x = −1.5)
  const aPush = Math.atan(4.9 / 15) / D;               // +18.09° (the push corner +3.40 is 4.9 m away)
  const g = R.gaps({ x: -1.5, y: -6.0 }, 3.4, 1, 1);
  assert.ok(Math.abs(g.gPull - (aMid - aPull)) < 1e-9 && Math.abs(g.gPull - 12.93) < 0.01, `gPull ${g.gPull}`);
  assert.ok(Math.abs(g.gPush - (aPush - aMid)) < 1e-9 && Math.abs(g.gPush - 12.38) < 0.01, `gPush ${g.gPush}`);
  // the manager's atan(4.9/15) − atan(1.5/15) = 12.38° is the gap to the corner on the FAR side of the hitter (gPush here),
  // equal to gPull for a hitter standing at +1.5 (mirror); 12.93° is gPull for a hitter at −1.5 (pull corner on his own side)
  assert.ok(Math.abs(R.gaps({ x: 1.5, y: -6.0 }, 3.4, 1, 1).gPull - 12.38) < 0.01);
});

test("3 handedness mirror: L at −X equals R at X with x negated and dir/id swapped", () => {
  const sw = { left: "right", right: "left", center: "center" };
  for (const side of ["fh", "bh"]) for (const off of [-0.5, 0.0, 0.15, 0.6]) for (const fx of [-3, -1, 0, 2.5]) for (const skill of [5, 12, 20]) for (const balance of [0.2, 1]) {
    const a = R.routesFor(base({ side, contactOffset: off, skill, balance, from: { x: fx, y: -11 }, inDir: { x: 0.3, y: -0.95 } }), envFor(0));
    const b = R.routesFor(base({ side, handed: "L", contactOffset: off, skill, balance, from: { x: -fx, y: -11 }, inDir: { x: -0.3, y: -0.95 } }), envFor(0));
    const flip = l => l.replace(/^(SLICE )?(LEFT|RIGHT) CORNER$/, (m, sl, d) => (sl || "") + (d === "LEFT" ? "RIGHT" : "LEFT") + " CORNER");   // corner labels are screen-side
    const key = (r, f = x => x) => `${r.lane}|${f(r.label)}|${r.risk}|${r.type}|${r.target.y}`;
    assert.equal(a.length, b.length);
    for (const r of a) {
      const m = b.find(x => x.lane === r.lane); assert.ok(m, r.lane);
      assert.equal(key(m), key(r, flip)); assert.ok(Math.abs(m.target.x + r.target.x) < 1e-12); assert.equal(m.dir, sw[r.dir]);
      assert.equal(m.id, `${sw[r.dir]}-${r.id.split("-")[1]}`);
    }
  }
});

test("4 landing spread over seeded swings; RISK_OUT neutral-set mean = 1.0000", () => {
  const mean = (R.RISK_OUT[1] + R.RISK_OUT[0] + R.RISK_OUT[1] + R.RISK_OUT[2]) / 4;
  assert.ok(Math.abs(mean - 1) < 1e-4, `neutral-set mean ${mean}`);
  const routes = R.routesFor(base(), envFor(0));
  for (const route of routes) for (const err of [0.04, 0.15, 0.35]) for (const q of [1, 0.5]) {
    const rng = mulberry(1000 + Math.round(err * 100) + q * 10), N = 2000, ins = [];
    let outs = 0, s0;
    for (let k = 0; k < N; k++) {
      const l = R.sampleLanding(route, q, err, rng); s0 = l;
      if (l.out) { outs++; assert.ok(Math.abs(l.x) > COURT.SGL || Math.abs(l.y) > COURT.L, "out lands beyond a line"); }
      else { assert.ok(Math.abs(l.x) <= COURT.SGL && Math.abs(l.y) <= COURT.L && Math.sign(l.y) === 1, "in lands inside"); ins.push(l); }
    }
    const p = s0.pOut, sd = Math.sqrt(p * (1 - p) / N);
    assert.ok(Math.abs(outs / N - p) <= 3 * sd + 1e-9, `out rate ${outs / N} vs ${p}`);
    const mx = ins.reduce((a, l) => a + l.x, 0) / ins.length, my = ins.reduce((a, l) => a + l.y, 0) / ins.length;
    const marginX = COURT.SGL - Math.abs(route.target.x), marginY = Math.min(COURT.L - Math.abs(route.target.y), Math.abs(route.target.y));
    if (marginX > 2.5 * s0.sdLat && marginY > 2.5 * s0.sdDepth) {   // untruncated: mean and SD match the formula
      assert.ok(Math.hypot(mx - route.target.x, my - route.target.y) < 0.10, `mean miss ${Math.hypot(mx - route.target.x, my - route.target.y)}`);
      const sx = Math.sqrt(ins.reduce((a, l) => a + (l.x - mx) ** 2, 0) / ins.length), sy = Math.sqrt(ins.reduce((a, l) => a + (l.y - my) ** 2, 0) / ins.length);
      assert.ok(Math.abs(sx / s0.sdLat - 1) < 0.10 && Math.abs(sy / s0.sdDepth - 1) < 0.10, `sd ${sx}/${s0.sdLat} ${sy}/${s0.sdDepth}`);
    }
  }
});

test("4b default ball: shotToTarget's aim is the bounce, and the scripted flight lands exactly there", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const take = re => { const m = html.match(re); assert.ok(m, "index.html still has " + re); return m[0]; };
  const src = [take(/const COURT = .*/), take(/const MOMENTUM = .*/), take(/const FLAT = .*/), take(/const flatAt = .*/),
    take(/function shotMomentum\([\s\S]*?\n\}/), take(/function planShot\(hitter, isServe, q, out, sv = null, type = "drive", aim = null\) \{[\s\S]*?\n\}/)].join("\n");
  const ctx = { Math: Object.create(Math), ball: { x: 1.0, y: -11.0, z: 1.0 }, pos: [{ x: 1, y: -11.5 }, { x: 0, y: 12 }],
    BODY: [{ aimBonus: 0, shotBonus: 0, serveBonus: 0 }, { aimBonus: 0, shotBonus: 0, serveBonus: 0 }], PLAYERS: [{ id: "sinner", side: "near" }, { id: "alcaraz", side: "far" }],
    SURF: () => ({ pace: 1, bounce: 1 }), handed: () => false, sideSign: i => (i === 0 ? -1 : 1), LineCalls: LC,
    shotPosture: 0, shotStyle: null, sideAim: null, offSmash: false, toSide: x => x,          // a plain drive, nothing special locked in
    clamp: (v, a, c) => Math.max(Math.min(a, c), Math.min(Math.max(a, c), v)) };   // same helper index.html defines
  ctx.Math.random = mulberry(7); ctx.rand = (a, c) => a + ctx.Math.random() * (c - a);
  vm.createContext(ctx); vm.runInContext(src, ctx);
  for (const aim of [{ x: -2.9, y: 9.0 }, { x: 3.4, y: 9.0 }, { x: 4.6, y: 8.0 }, { x: 0.3, y: 12.8 }]) {
    for (const out of [false, true]) {
      const sh = ctx.planShot(0, false, 0.8, out, null, "drive", aim);
      // in: the aim, kept between the singles lines; out: the aim, pushed clearly past the paint (LineCalls.clearOut). Never re-randomised.
      const want = out ? LC.clearOut(aim.x, aim.y) : { x: Math.max(-COURT.SGL, Math.min(COURT.SGL, aim.x)), y: aim.y };
      assert.ok(sh.bounce.x === want.x && sh.bounce.y === want.y, "bounce = aim");
      assert.equal(sh.out, out, "OUT stays sh.out");
      const u = 1, x = sh.from.x + (sh.bounce.x - sh.from.x) * u + sh.curve * Math.sin(Math.PI * u), y = sh.from.y + (sh.bounce.y - sh.from.y) * u;   // stepRally's flight
      assert.ok(Math.abs(x - want.x) < 1e-9 && Math.abs(y - want.y) < 1e-12, "lands on the bounce");
    }
  }
});

test("5 R3 joint heights (player_anatomy.json @ 026796f): high and low bands each drop a route; a 3-route set", () => {
  const sin = R.jointHeights("sinner", 1.91), alc = R.jointHeights("alcaraz", 1.83);
  assert.ok(Math.abs(sin.shoulderH - 0.818 * 1.91) < 1e-9 && Math.abs(sin.kneeH - 0.285 * 1.91) < 1e-9, "Sinner: population ratios");
  assert.ok(Math.abs(alc.shoulderH - 0.7983 * 1.83) < 1e-9 && Math.abs(alc.kneeH - 0.2931 * 1.83) < 1e-9, "Alcaraz: MEASURED ratios (medium)");
  for (const id of ["alcaraz", "davidovich-fokina", "fritz", "kyrgios", "medvedev", "shelton"]) assert.ok(R.JOINT_MEASURED[id], id);
  assert.equal(Object.keys(R.JOINT_MEASURED).length, 6); assert.equal(R.JOINT_POP.ankle, 0.039);
  const env = envFor(0, { shoulderH: alc.shoulderH, kneeH: alc.kneeH });
  // HIGH: just above Alcaraz's shoulder (1.461 m) the short angle drops; just below it stays → a 3-route set from height alone
  const hi = R.routesFor(base({ contactH: alc.shoulderH + 0.01 }), env), hiBelow = R.routesFor(base({ contactH: alc.shoulderH - 0.01 }), env);
  assert.ok(!lanes(hi).short && lanes(hiBelow).short, "high drops the short angle at the shoulder edge");
  assert.equal(hi.length, 3, "high → 3 routes (pull, middle, push)"); assert.deepEqual(hi.why.dropped, { short: ["high"] });
  // LOW: just below the knee (0.536 m) push and short drop; just above they stay
  const lo = R.routesFor(base({ contactH: alc.kneeH - 0.01 }), env), loAbove = R.routesFor(base({ contactH: alc.kneeH + 0.01 }), env);
  assert.ok(hard(lanes(lo).push) && !lanes(loAbove).push.tough, "low drops push at the knee edge"); assert.deepEqual(lo.why.dropped, { push: ["low"], short: ["low"] });
  // skill < 12 alone → 3 routes
  assert.equal(R.routesFor(base({ skill: 11 }), envFor(0)).length, 3);
});
