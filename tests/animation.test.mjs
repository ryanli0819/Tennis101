// node --test tests/animation.test.mjs — Body Motion Engineer. HQ-20261207-001.PM.3 Phase B (option B): the ONE segment overrides step.
// Ratio-table tests and the nose->ankle chain test ("3 SOURCED segments + 1 ESTIMATED"; never call it fully SOURCED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const rel = p => new URL("../" + p, import.meta.url);
const SEG = require("../src/body/segment-table.js");
const BS = require("../src/body/skeleton.js");
const GP = require("../src/body/gallery-pose.js");
const GS = require("../src/body/gallery-skeletons.js");
const HAND = require("../src/players/handedness.js");
require("../src/body/stroke-chain.js"); const SC = globalThis.StrokeChain;
const W = require("../src/walkon/walkon.js");
const PIN = "aed9d570e98610084cc4cd32d08b01561def0673ec5bf53e5ccf39ba0645d7a5";
const ALL = [...Object.keys(BS.SKELETONS), ...GS.order];
GP._internal.clearRegistry(); GP.registerSkeletons(GS.source, GS.entries);
const skOf = id => BS.skeletonFor(id) || GP.skeletonOf(id);
const baseOf = id => BS.SKELETONS[id] || GS.entries[id];
const D2R = Math.PI / 180;

test("ratio table: segment-ratios.json is RD's table r4 (sha256 pinned), the browser copy is byte-identical, a one-byte change throws", () => {
  const raw = readFileSync(rel("datasets/anatomy/segment-ratios.json"));
  assert.equal(createHash("sha256").update(raw).digest("hex"), PIN);
  assert.equal(SEG.TABLE_SHA256, PIN); assert.equal(SEG.sha256, PIN);
  assert.equal(require("../src/body/segment-ratios.data.js"), raw.toString("latin1"), "segment-ratios.data.js carries the exact text");
  execFileSync(process.execPath, [new URL("../src/body/tools/segment-ratios-data.mjs", import.meta.url).pathname, "--check"]);
  assert.equal(SEG.sha256Ascii("abc"), createHash("sha256").update("abc").digest("hex"));
  const text = raw.toString("latin1");
  assert.throws(() => SEG.build(text.replace('"shank"', '"shank" ')), e => e.code === "SHA_MISMATCH");
  assert.throws(() => SEG.build(""), e => e.code === "NO_TABLE");
});

test("ratio table r4 values re-asserted: headNeck 0.0906 (ESTIMATED), trunk 0.288, thigh 0.245, shank 0.246, upperArm 0.186 (SOURCED Winter 2009 Fig 4.1) for all 22 pros", () => {
  const J = JSON.parse(readFileSync(rel("datasets/anatomy/segment-ratios.json"), "utf8"));
  const want = { headNeck: [0.0906, "ESTIMATED"], trunk: [0.288, "SOURCED"], thigh: [0.245, "SOURCED"], shank: [0.246, "SOURCED"], upperArm: [0.186, "SOURCED"] };
  for (const [k, [v, lab]] of Object.entries(want)) { const s = J.segments.find(x => x.key === k); assert.ok(s, k); assert.equal(s.value, v, k); assert.match(s.label, new RegExp("^" + lab), k + " segment label"); }
  assert.deepEqual(SEG.ids().sort(), [...ALL].sort(), "22 pros, the same ids as the skeleton tables");
  for (const id of ALL) for (const [k, [v]] of Object.entries(want)) assert.equal(SEG.fractionsOf(id)[k], v, id + "." + k);
});

test("one key list: OVERRIDE_KEYS = headNeck, upperArm, trunk, thigh, shank (frozen); shoulderWidth is NOT in it (held, Kyle Dec 8 2026); every row names a skeleton bone", () => {
  assert.deepEqual(SEG.OVERRIDE_KEYS.map(o => o.key), ["headNeck", "upperArm", "trunk", "thigh", "shank"]);
  assert.ok(Object.isFrozen(SEG.OVERRIDE_KEYS) && SEG.OVERRIDE_KEYS.every(Object.isFrozen));
  assert.ok(!SEG.OVERRIDE_KEYS.some(o => o.key === "shoulderWidth" || o.bone === "shoulder"));
  for (const o of SEG.OVERRIDE_KEYS) assert.ok(o.bone in BS.skeletonFor("sinner").L, o.bone);
});

test("nose->ankle chain (3 SOURCED segments + 1 ESTIMATED) is 0.8696 H +- 0.001 for all 22 pros, on the skeleton the game builds (no fallback)", () => {
  assert.equal(SEG.CHAIN_H, 0.8696); assert.equal(SEG.CHAIN_TOL_H, 0.001); assert.match(SEG.CHAIN_LABEL, /3 SOURCED segments .*\+ 1 ESTIMATED/); assert.doesNotMatch(SEG.CHAIN_LABEL, /fully SOURCED/);
  assert.equal(BS.NOSE_TO_ANKLE_H, 0.87, "the 0.87 constant is unchanged (it still scales the bones the table does not set)");
  for (const id of ALL) {
    const sk = skOf(id), L = sk.L, c = (L.shank + L.thigh + L.trunk + L.neck * Math.cos(sk.neckNeutralDeg * D2R)) / sk.heightM;
    assert.ok(Math.abs(c - 0.8696) <= 0.001, id + " chain " + c); assert.ok(Math.abs(sk.chainH - c) < 1e-12);
  }
});

test("overrides applied for all 22: upperArm/trunk/thigh/shank = table x H, neck = headNeck x H / cos(neckNeutral); shoulder, forearm, hand, foot, pelvis exactly as on d59648c (ratio x k x H)", () => {
  for (const id of ALL) {
    const sk = skOf(id), S = baseOf(id), H = S.heightM, k = BS.scaleK(S), F = SEG.fractionsOf(id);
    for (const b of ["upperArm", "trunk", "thigh", "shank"]) assert.ok(Math.abs(sk.L[b] - F[b] * H) < 1e-12, id + " " + b);
    assert.ok(Math.abs(sk.L.neck - F.headNeck * H / Math.cos(S.neckNeutralDeg * D2R)) < 1e-12, id + " neck");
    for (const b of ["shoulder", "forearm", "hand", "foot"]) assert.equal(sk.L[b], S.ratio[b] * k * H, id + " " + b + " unchanged");
    assert.equal(sk.L.pelvis, S.pelvisM);
    assert.match(sk.labels.upperArm, /SOURCED/); assert.match(sk.labels.neck, /ESTIMATED/);
  }
});

test("missing pro or key throws, no fallback: unknown id at every lookup, a table without a key, a value that is not a fraction, a bad label, a height that differs", () => {
  for (const f of ["fractionsOf", "labelsOf", "heightOf", "walkOf"]) assert.throws(() => SEG[f]("nobody"), e => e.code === "MISSING_PRO", f);
  assert.throws(() => BS.resolveSkeleton("nobody", BS.SKELETONS.sinner), e => e.code === "MISSING_PRO");
  assert.equal(BS.skeletonFor("nobody"), null, "skeletonFor keeps its contract (null = no skeleton in the match)");
  assert.throws(() => GP.skeletonOf("nobody"), e => e.code === "NO_BONE_TABLE");
  const J = () => JSON.parse(readFileSync(rel("datasets/anatomy/segment-ratios.json"), "utf8"));
  const bad = (mut, code) => { const j = J(); mut(j); assert.throws(() => SEG._internal.fromParsed(j, "test"), e => e.code === code, code); };
  bad(j => { delete j.perPro.fils.segments.shank; }, "MISSING_KEY");
  bad(j => { j.perPro.fils.segments.upperArm.value = null; }, "BAD_VALUE");
  bad(j => { j.perPro.fils.segments.upperArm.value = 1.86; }, "BAD_VALUE");
  bad(j => { j.perPro.fils.segments.trunk.label = "GUESS"; }, "BAD_LABEL");
  bad(j => { j.perPro.fils.segments.trunk.value = 0.30; }, "CHAIN");
  bad(j => { j.schema = "x"; }, "BAD_SCHEMA");
  const S = JSON.parse(JSON.stringify(BS.SKELETONS.sinner)); S.heightM = 1.9;
  assert.throws(() => BS.resolveSkeleton("sinner", S), e => e.code === "HEIGHT");
  const T = JSON.parse(JSON.stringify(BS.SKELETONS.sinner)); delete T.ratio.trunk;
  assert.throws(() => BS.resolveSkeleton("sinner", T), e => e.code === "MISSING_KEY");
});

test("heights SOURCED (ATP profile): the roster the match uses equals the table for all 22 (mensik 1.96 m, davidovich-fokina 1.80 m, jodar 1.91 m)", () => {
  const src = readFileSync(rel("src/serve/motion/roster-serves.js"), "utf8") + readFileSync(rel("index.html"), "utf8");
  for (const id of ALL) {
    const m = src.match(new RegExp(`id: "${id}",[^\\n]*\\n?[^\\n]*?heightM: ([0-9.]+)`)); assert.ok(m, id);
    assert.equal(+m[1], SEG.heightOf(id), id + " roster height = table"); assert.equal(baseOf(id).heightM, SEG.heightOf(id), id + " skeleton height = table");
  }
  assert.equal(SEG.heightOf("mensik"), 1.96); assert.equal(SEG.heightOf("davidovich-fokina"), 1.8); assert.equal(SEG.heightOf("jodar"), 1.91);
});

test("precomputed once, 0 per-frame allocation: skeletonFor / skeletonOf return the same frozen object every call; table views are frozen", () => {
  for (const id of ALL) { const a = skOf(id); assert.equal(skOf(id), a, id); assert.ok(Object.isFrozen(a) && Object.isFrozen(a.L), id); assert.ok(Object.isFrozen(SEG.walkOf(id)) && Object.isFrozen(SEG.fractionsOf(id))); }
  assert.ok(Object.isFrozen(SEG.STROKE));
  assert.equal(BS.skeletonFor("alcaraz").limits, BS.limitsTable(), "limits are read live (joints.json loads async in the browser)");
});

test("lefties are exactly Shelton, Tien and Nadal (HANDEDNESS); the table agrees; lengths do not depend on the hand", () => {
  assert.deepEqual(ALL.filter(HAND.lefty).sort(), ["nadal", "shelton", "tien"]);
  const J = JSON.parse(readFileSync(rel("datasets/anatomy/segment-ratios.json"), "utf8"));
  for (const id of ALL) assert.equal(J.perPro[id].lefty, HAND.lefty(id), id);
});

test("stroke chain: its levels and upper arm are the table's (kneeZ 0.285, hipZ 0.530, shoulderZ 0.818, upperArm 0.186 H), byte-equal to the Winter literals it had", () => {
  assert.deepEqual({ kneeZ: SC.W.kneeZ, hipZ: SC.W.hipZ, shoulderZ: SC.W.shoulderZ, ankleZ: SC.W.ankleZ, upperArm: SC.W.upperArm }, { kneeZ: 0.285, hipZ: 0.53, shoulderZ: 0.818, ankleZ: 0.039, upperArm: 0.186 });
  assert.equal(SC.W.kneeZ - SC.W.ankleZ, 0.285 - 0.039); assert.equal(SEG.STROKE.upperArm, SEG.fractionsOf("sinner").upperArm);
});

test("stroke chain r2: every pro swings on HIS bones (StrokeChain.bodyOf = runtime skeleton L / heightM for upperArm, forearm, trunk, thigh, shank, foot), frozen and built once, for all 22", () => {
  assert.deepEqual([...SC.BODY_KEYS], ["upperArm", "forearm", "trunk", "thigh", "shank", "foot"]);
  for (const id of ALL) { const b = SC.bodyOf(id), sk = skOf(id);
    for (const k of SC.BODY_KEYS) assert.ok(Math.abs(b[k] - sk.L[k] / sk.heightM) < 1e-12, id + "." + k);
    assert.ok(Math.abs(b.kneeZ - (0.039 + b.shank)) < 1e-12 && Math.abs(b.hipZ - (b.kneeZ + b.thigh)) < 1e-12 && Math.abs(b.shoulderZ - (b.hipZ + b.trunk)) < 1e-12, id + " levels");
    assert.ok(Object.isFrozen(b) && SC.bodyOf(id) === b, id + " frozen, same object every call"); }
  assert.notEqual(SC.bodyOf("sinner").forearm, SC.bodyOf("tien").forearm, "per-pro, not one generic body");
});

test("stroke chain r2: the posed bones are the pro's lengths x H (upper arm, forearm + grip, thigh, shank, trunk, ankle->toe) for a right- and a left-hander; no pro / no H throws, no fallback", () => {
  for (const [id, hs] of [["sinner", 1], ["tien", -1], ["fils", 1]]) { const b = SC.bodyOf(id), H = 1.88 + (b.heightM - 1.88) * 2, zc = 1, keys = SC.keysFor("fh", { sliceEnd: 4.5 });
    for (const tau of [-0.5, -0.2, 0, 0.1]) { const F = SC.pose(SC.sample(keys, tau, { id, zc, s: H / 1.85 }), { id, H, zc, hand: hs }), J = F.J, d = (a, c) => Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z);
      for (const sd of ["L", "R"]) { assert.ok(Math.abs(d(J["shoulder" + sd], J["elbow" + sd]) - b.upperArm * H) < 1e-9, id + " upper arm " + sd);
        assert.ok(Math.abs(d(J["elbow" + sd], J["hand" + sd]) - (b.forearm + SC.EST.gripFromWrist) * H) < 1e-9, id + " forearm " + sd);
        assert.ok(Math.abs(d(J["hip" + sd], J["knee" + sd]) - b.thigh * H) < 1e-9 && Math.abs(d(J["knee" + sd], J["ankle" + sd]) - b.shank * H) < 1e-9, id + " leg " + sd);
        assert.ok(Math.abs(d(J["ankle" + sd], J["toe" + sd]) - b.foot * H) < 1e-9, id + " foot (3D ankle->toe, rigid foot pitched about the ankle) " + sd); }
      assert.ok(Math.abs(d(J.pelvis, J.shoulderMid) - b.trunk * H) < 1e-9, id + " trunk");
      assert.ok(F.angles.elbowR <= SC.LIM.elbowMax + 1e-9 && F.angles.elbowL <= SC.LIM.elbowMax + 1e-9 && F.angles.kneeL <= SC.LIM.kneeMax && F.angles.kneeR <= SC.LIM.kneeMax, id + " limits"); } }
  const keys = SC.keysFor("fh", { sliceEnd: 4.5 }), q = SC.sample(keys, 0, { id: "sinner", zc: 1, s: 1 });
  assert.throws(() => SC.pose(q, { H: 1.9, zc: 1, hand: 1 }), e => e.code === "NO_ID");
  assert.throws(() => SC.pose(q, { id: "sinner", zc: 1, hand: 1 }), e => e.code === "NO_H");
  assert.throws(() => SC.pose(q, { id: "nobody", H: 1.9, zc: 1, hand: 1 }), e => e.code === "NO_BODY");
  assert.throws(() => SC.sample(keys, 0, { zc: 1, s: 1 }), e => e.code === "NO_ID");
});

const d3 = (a, c) => Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z);
test("stroke chain r3: the foot pitches rigidly about the ankle (toe = ankle + foot x (dir cos phi, -sin phi), phi from heel): 3D ankle->toe = foot x H within 0.1 % for all 22 pros x fh/bh2/bh1/slice, both feet, every sample; heel up sends the toe DOWN (never above the ankle); toe height >= 0", () => {
  const worst = { dev: 0, toe: 9 }; let tracks = 0, lifted = 0;
  for (const id of ALL) { const b = SC.bodyOf(id), h = b.heightM, L = b.foot * h, hs = HAND.lefty(id) ? -1 : 1;
    for (const kind of ["fh", "bh2", "bh1", "slice"]) { const keys = SC.keysFor(kind, { sliceEnd: 4.5 });
      for (const sd of ["L", "R"]) { tracks++; let mx = 0;
        for (let i = 0; i <= 240; i++) { const tau = -1 + i * (2 / 240), q = SC.sample(keys, tau, { id, zc: 1, s: h / 1.85 }), J = SC.pose(q, { id, H: h, zc: 1, hand: hs }).J;
          const A = J["ankle" + sd], T = J["toe" + sd], dev = Math.abs(d3(A, T) / L - 1); mx = Math.max(mx, dev);
          assert.ok(T.z <= A.z + 1e-12, id + " " + kind + " toe " + sd + " above the ankle at tau " + tau.toFixed(3));
          assert.ok(T.z >= 0, id + " " + kind + " toe " + sd + " below the court at tau " + tau.toFixed(3));
          worst.toe = Math.min(worst.toe, T.z);
          const heel = (hs < 0 ? (sd === "L" ? q.fR : q.fL) : q["f" + sd]).heel; if (heel > 0.05) { lifted++; assert.ok(T.z < A.z, id + " heel up but toe not below the ankle"); } }
        assert.ok(mx <= 0.001, id + " " + kind + " " + sd + " ankle->toe deviates " + (mx * 100).toFixed(4) + " %"); worst.dev = Math.max(worst.dev, mx); } } }
  assert.equal(tracks, 176); assert.ok(lifted > 0, "the sweep must include heel-up frames");
  // phi itself: at full heel (1) the toe drop is the old heel term 0.04 s (s = H / 1.85), so the toe z is unchanged from r2
  const k = SC.keysFor("fh", { sliceEnd: 4.5 });
  for (const id of ["sinner", "nakashima", "shelton"]) { const h = SC.bodyOf(id).heightM, s = h / 1.85;
    for (let i = 0; i <= 60; i++) { const q = SC.sample(k, -1 + i / 30, { id, zc: 1, s }), J = SC.pose(q, { id, H: h, zc: 1, hand: HAND.lefty(id) ? -1 : 1 }).J;
      const m = HAND.lefty(id) ? { L: "R", R: "L" } : { L: "L", R: "R" };   // the mirror swaps foot names for a lefty
      for (const sd of ["L", "R"]) assert.ok(Math.abs((J["ankle" + sd].z - J["toe" + sd].z) - q["f" + m[sd]].heel * 0.04 * s) < 1e-12, id + " toe drop " + sd); } }
});

test("walk-on: every pro's figure levels come from the table; figure-to-camera gap |EYE x H - figure eye level| <= 0.10 m for all 22 (EYE 0.94 GAME-DESIGN, eye level SOURCED)", () => {
  const src = readFileSync(rel("src/walkon/walkon.js"), "utf8"); const EYE = +src.match(/const EYE = ([0-9.]+)/)[1]; assert.equal(EYE, 0.94);
  for (const id of ALL) { const w = SEG.walkOf(id), H = SEG.heightOf(id); assert.ok(Math.abs(EYE - w.eye) * H <= 0.10, id + " gap " + Math.abs(EYE - w.eye) * H);
    assert.ok(Math.abs(w.shoulder - 0.818) < 1e-9 && Math.abs(w.hip - 0.53) < 1e-9 && Math.abs(w.nose - 0.9086) < 1e-9 && w.eye === 0.936, id); }
  const P = id => ({ id, shirt: "#111", shorts: "#222", lefty: HAND.lefty(id), heightM: SEG.heightOf(id) });
  const c = W.prepare({ you: P("sinner"), opp: P("shelton"), venue: "wimbledon", session: "day", look: () => ({ skin: "#c", hair: ["#1", "#2", "#3"], L: {}, racket: { frame: "#f", accent: "#a" } }) });
  assert.ok(Object.isFrozen(c.opp.lv) && c.opp.lv.hip > 11 && c.opp.lv.hip < 11.5, "levels computed once at prepare (21.4-unit figure)");
  assert.throws(() => W.prepare({ you: P("sinner"), opp: { ...P("shelton"), id: "nobody" }, venue: "wimbledon", session: "day", look: () => ({ skin: "#c", hair: ["#1", "#2", "#3"], L: {}, racket: { frame: "#f", accent: "#a" } }) }), /no row for pro|nobody/);
});

/* HQ-20261207-001.PM.6: the match sprite (src/body/sprite-rig.js) is one 3D figure on THIS pro's bones x H. The full drawn-joint sweep
   (index.html in a vm, every run-cycle kind, stroke, serve, both ends, 22 pros) is the work dir's tools/measure-segments.mjs; this test
   is the rig alone on seeded random targets, some out of reach. */
const SR = require("../src/body/sprite-rig.js");
test("sprite rig: every bone = bodyOf(id) x H (1e-9), knees only fold forward (<= 137 deg), elbows <= 145 deg, for all 22 pros, both ends, both hands, targets in and out of reach; no id / H / build or an unknown pro throws", () => {
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const V = (a, b) => [a.x - b.x, a.y - b.y, a.z - b.z], L = a => Math.hypot(...a), dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ang = (a, m, c) => { const u = V(a, m), w = V(c, m); return 180 - Math.acos(Math.max(-1, Math.min(1, dotp(u, w) / (L(u) * L(w))))) / D2R; };
  let n = 0;
  for (const id of ALL) {
    const b = SC.bodyOf(id), H = 1.7 + rnd() * 0.4;
    for (const R of [1, -1]) for (const RH of [1, -1]) for (let s = 0; s < 40; s++) {
      const far = s % 4 === 3;   // every 4th sample: feet and hand far out of reach
      const foot = () => ({ dx: (rnd() - 0.5) * (far ? 6 : 1.2), dy: (rnd() - 0.5) * (far ? 2 : 0.5), lift: rnd() * (far ? 0.6 : 0.1), sole: rnd() });
      const A = { bob: rnd() * 0.03, lean: (rnd() - 0.5) * 0.3, crouch: rnd() * 0.15, bend: rnd() * 0.1, feet: [foot(), foot()], knees: [{ dx: (rnd() - 0.5) * 0.4, dy: (rnd() - 0.5) * 0.1 }, { dx: (rnd() - 0.5) * 0.4, dy: (rnd() - 0.5) * 0.1 }], arms: [rnd(), rnd()] };
      const grip = { x: (rnd() - 0.5) * (far ? 4 : 1.2), y: R * -11 + (rnd() - 0.5) * (far ? 4 : 0.8), z: 0.3 + rnd() * (far ? 3 : 1.4) };
      const r = SR.solve({ id, H, build: 0.9 + rnd() * 0.2, x: 0, y: R * -11, R, RH, A, yawT: (rnd() - 0.5) * 2, yawH: (rnd() - 0.5) * 2, tilt: (rnd() - 0.5) * 0.05, grip, free: { mode: "swing", dir: rnd() - 0.5, up: rnd() - 0.5, arm: rnd() } });
      const bl = SR.boneLengths(r), want = { Thigh: b.thigh, Shank: b.shank, Foot: b.foot };
      for (const k of ["screenL", "screenR"]) for (const s2 in want) assert.ok(Math.abs(bl[k + s2] / (want[s2] * H) - 1) < 1e-9, `${id} ${k}${s2} ${bl[k + s2]} vs ${want[s2] * H}`);
      for (const [key, f] of [["trunk", b.trunk], ["headNeck", b.headNeck], ["racketUpperArm", b.upperArm], ["freeUpperArm", b.upperArm], ["racketForearm", b.forearm], ["freeForearm", b.forearm]])
        assert.ok(Math.abs(bl[key] / (f * H) - 1) < 1e-9, `${id} ${key} ${bl[key]} vs ${f * H}`);
      for (let k = 0; k < 2; k++) {
        assert.ok(ang(r.hip[k], r.knee[k], r.ankle[k]) <= SC.LIM.kneeMax + 1e-6, `${id} knee flex`);
        const ax = V(r.ankle[k], r.hip[k]), kv = V(r.knee[k], r.hip[k]), t = dotp(kv, ax) / dotp(ax, ax), pp = kv.map((c, j) => c - ax[j] * t);
        { const fv = dotp(pp, [r.fwdH.x, r.fwdH.y, r.fwdH.z]); assert.ok(fv >= -1e-9, `${id} knee folds backward (R ${R}, sample ${s}) fwd ${fv} off ${L(pp)} flex ${ang(r.hip[k], r.knee[k], r.ankle[k])} short ${r.short.leg} hipAnkle ${JSON.stringify(ax)} fwdH ${JSON.stringify(r.fwdH)}`); }
      }
      for (const a of [r.racket, r.free]) assert.ok(ang(a.shoulder, a.elbow, a.wrist) <= SC.LIM.elbowMax + 1e-6, `${id} elbow flex`);
      n++;
    }
  }
  assert.equal(n, ALL.length * 160);
  const ok = { id: "sinner", H: 1.9, build: 1, x: 0, y: -11, R: 1, RH: 1, A: { feet: [{ dx: -0.2 }, { dx: 0.2 }], knees: [] }, grip: { x: 0.3, y: -11, z: 1 } };
  assert.doesNotThrow(() => SR.solve(ok));
  for (const bad of [{ id: undefined }, { id: "" }, { H: 0 }, { H: undefined }, { build: 0 }]) assert.throws(() => SR.solve({ ...ok, ...bad }), SR.SpriteRigError);
  assert.throws(() => SR.solve({ ...ok, id: "no-such-pro" }));
});
test("serve figure true scale: fitSkeletonOf fits all 22 pros (no fallback), scaledSkeleton(sk, H) = every bone x H / heightM, frozen, the same object every call", () => {
  for (const id of ALL) {
    const sk = BS.fitSkeletonOf(id); assert.ok(sk && sk.L, id + " has a fit skeleton");
    const H = sk.heightM + 0.07, s2 = BS.scaledSkeleton(sk, H);
    for (const bn in sk.L) assert.ok(Math.abs(s2.L[bn] / sk.L[bn] - H / sk.heightM) < 1e-12, id + " " + bn);
    assert.equal(s2.heightM, H); assert.ok(Object.isFrozen(s2) && Object.isFrozen(s2.L)); assert.equal(BS.scaledSkeleton(sk, H), s2);
    assert.equal(BS.scaledSkeleton(sk, sk.heightM), sk);
  }
  assert.equal(BS.fitSkeletonOf("no-such-pro"), null);
});

/* HQ-20261207-001.PM.6 r2 (manager ruling R2, racket-follows-hand accepted): near contact the drawn racket must stay on the physics grip.
   "Physics grip" = the grip drawRacket was given at base 2ab1abe: racketPose(i, pos).g, mixed with the stroke chain's racket grip by the
   chain weight fw (index.html drawPlayer: if (fw > 0) rp.g = mix3(rp.g, fk.racket.g, fw)). The drawn racket is the grip drawRacket gets now
   (rG = the drawn hand). MEASURED on the real game page (tests/game-page-rig.mjs), all 22 pros, both ends, planted and moving, fh / bh2 /
   smash, tau -1.3 .. +1.0 s and the fade, 60 Hz. Tolerance 0.03 m: the manager's GAME-DESIGN tolerance. */
test("drawn racket within 0.03 m of the physics grip whenever chain weight >= 0.98: all 22 pros x fh / bh2 / smash, both ends, planted and moving", async () => {
  const { loadPage } = await import("./game-page-rig.mjs");
  const pg = loadPage({ seed: 7 });
  pg.run(`BodyJoints.use(${readFileSync(rel("datasets/anatomy/joints.json"), "utf8")})`);
  let T = 1000; pg.ctx.performance.now = () => T;
  pg.run(`
    globalThis.__rg = []; globalThis.__drawRacket0 = drawRacket; globalThis.__rp0 = racketPose; globalThis.__rpRaw = null; globalThis.__fk0 = strokeFK; globalThis.__fk = null;
    racketPose = function (i, p) { const r = __rp0(i, p); globalThis.__rpRaw = { x: r.g.x, y: r.g.y, z: r.g.z }; return r; };
    drawRacket = function (grip, u, n, look, ox, oy) { __rg.push({ x: grip.x, y: grip.y, z: grip.z }); return __drawRacket0(grip, u, n, look, ox, oy); };
    strokeFK = function (i, p) { const r = __fk0(i, p); globalThis.__fk = r ? { g: { x: r.racket.g.x, y: r.racket.g.y, z: r.racket.g.z } } : null; return r; };
  `);
  const ids = pg.json("ROSTER.map(r => r.id)"); assert.equal(ids.length, 22);
  const TOL = 0.03, stat = {};
  for (const id of ids) for (const side of [0, 1]) {
    const o = id === "sinner" ? "alcaraz" : "sinner", you = side === 0 ? id : o, opp = side === 0 ? o : id;
    for (const kind of ["fh", "bh2", "smash"]) for (const moving of [false, true]) {
      const i = side;
      pg.run(`startMatch({ bestOf: 3, tbTo: 7, surface: "clay", venue: "roland-garros", playerId: "${you}", firstServer: 1, opponentId: "${opp}" })`); pg.down("Escape");
      pg.run(`rally = null; ball = null; for (const p of pos) { p.motion = null; p.hitServe = false; p.sc = null; }
        globalThis.__kind = "${kind}"; globalThis.__ttc = 2; if (!globalThis.__sk0) { globalThis.__sk0 = strokeKind; globalThis.__eta0 = contactETA; }
        strokeKind = () => __kind; contactETA = () => __ttc;
        Object.assign(pos[${i}], { x: ${side ? -1 : 1}, y: ${side ? 11 : -11}, vx: ${moving ? 3 : 0}, vy: 0, air: 0, slide: 0, plant: 0, sc: null, hitT: -9, hitZ: 1, strokeSide: ${kind === "bh2" ? -1 : 1}, strokeType: "flat", hitLob: false, hitSmash: ${kind === "smash"} });
        ball = { x: 0, y: 0, z: 1 }; clock = 10;
        rally = { serve: null, shot: { recv: ${i}, isServe: false, t: 0, t1: 0.5, t2: 0.7, bounce: { x: pos[${i}].x, y: pos[${i}].y }, end: { x: pos[${i}].x + 0.7, y: pos[${i}].y, z: 1 }, kick: { side: 0 }, lob: false, smash: ${kind === "smash"}, smashZ: 2.4 } };`);
      const sample = () => {
        pg.run(`__rg.length = 0; drawPlayer(${i}, pos[${i}], swing[${i}]);`);
        const s = pg.json(`(() => { const r = SpriteRig.last[${i}]; return { fw: r.fw, rg: __rg, raw: __rpRaw, fk: __fk }; })()`);
        if (s.fw < 0.98) return;
        const st = stat[kind] = stat[kind] || { n: 0, max: 0, worst: null };
        assert.equal(s.rg.length, 1, `${id} ${kind}: the racket is drawn once per drawPlayer`);
        const w = s.fw, g = s.fk ? { x: s.raw.x + (s.fk.g.x - s.raw.x) * w, y: s.raw.y + (s.fk.g.y - s.raw.y) * w, z: s.raw.z + (s.fk.g.z - s.raw.z) * w } : s.raw;
        const d = Math.hypot(s.rg[0].x - g.x, s.rg[0].y - g.y, s.rg[0].z - g.z);
        st.n++; if (d > st.max) { st.max = d; st.worst = id; }
      };
      for (let k = 0; k <= 78; k++) { const tau = -1.3 + k / 60; T += 1 / 60; pg.run(`clock += 1 / 60; __ttc = ${-tau};`); sample(); }
      pg.run(`pos[${i}].hitT = clock;`);
      for (let k = 0; k < 60; k++) { T += 1 / 60; pg.run(`clock += 1 / 60;`); sample(); }
      pg.run(`rally = null;`);
      for (let k = 0; k < 20; k++) { T += 1 / 60; pg.run(`clock += 1 / 60;`); sample(); }
      pg.run(`strokeKind = __sk0; contactETA = __eta0;`);
    }
  }
  for (const kind of ["fh", "bh2", "smash"]) {
    const st = stat[kind]; assert.ok(st && st.n > 0, kind + ": frames with chain weight >= 0.98");
    assert.ok(st.max <= TOL, `${kind}: drawn racket ${st.max.toFixed(4)} m from the physics grip (worst ${st.worst}), tolerance ${TOL} m`);
  }
});
