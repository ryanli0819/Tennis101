// GALLERY-ONLY SKELETON REGISTRY for all 22 pros (HQ-20261201-002.PM.C; Kyle's ruling Dec 2 12:56 AM ET). New files only; the match never loads them.
// alcaraz + sinner: main's SKELETONS (win). The other 20: src/body/gallery-skeletons.js (generated from RD stage A + stage B + a separate overrides layer),
// registered here through GalleryPose.registerSkeletons. Every table is ESTIMATED / low n: these tests prove geometry and limit logic, not that a table is the real body.
// KNOWN FAILING FOR ONE PRO: fils (see the two 'fils' tests): with the manager's Fils neck swap the crossed-arm pose binds shoulder adduction (anchor 0.87: 96 of 601 frames over 30 deg, peak 33.57 deg; at the 0.90 anchor it was 7 of 601, 30.04-30.66 deg);
// the limit is never moved; the failing test is marked { todo } so it is reported, not hidden.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { PerformanceObserver } from "node:perf_hooks"; import v8 from "node:v8";
const require = createRequire(import.meta.url);
const BS = require("../src/body/skeleton.js"), HAND = require("../src/players/handedness.js"), GP = require("../src/body/gallery-pose.js"), GS = require("../src/body/gallery-skeletons.js");
const { generate, PINS, PATHS } = await import("../src/body/tools/gallery-skeletons/generate.mjs");
const rel = p => new URL("../" + p, import.meta.url), bytes = p => readFileSync(rel(p)), sha = b => createHash("sha256").update(b).digest("hex");
const POSE = "arms_crossed_shrug", TOL = 1e-6, D = 180 / Math.PI;
const SHA_A = "d251c0ff3022c3ab66503b6b6744a4993bfc14b1629e22516d84788ac8588381", SHA_B = "1976fdd51623372b77b4c27a388fcceaa2fd94a85f7bf822f3b4a903467845fc";
const SHA_OVERRIDES = "310f531a98f958eadf186569854f49256dc2e9d61d9a22d312cfd9f9ffe37d10";   // pinned: deleting or editing an override line fails this test on purpose (re-pin + regenerate)
const MAIN = ["sinner", "alcaraz"], STAGE_A = ["shelton", "tien", "nadal"], ALL = [...MAIN, ...GS.order];
const RD_DIR = "/workspace/tennis101-hq/work/HQ-20261201-002.RD.2/anatomy-lab/bone_tables";
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const snap = J => JSON.stringify(J);
GP.registerSkeletons(GS.source, GS.entries);     // explicit opt-in, once, for the per-pro tests below (this file runs in its own process)
const skOf = id => GP._internal.contextFor(id).sk;

// ---------------------------------------------------------------- pins, generator, overrides
test("sha pins: stage A and stage B inputs, the generator's pins, the overrides file, and the data file's own record all agree", () => {
  assert.equal(sha(bytes(PATHS.stageA)), SHA_A, "stage A fixture changed"); assert.equal(sha(bytes(PATHS.stageB)), SHA_B, "stage B fixture changed");
  assert.equal(PINS.stageA, SHA_A); assert.equal(PINS.stageB, SHA_B);
  assert.equal(sha(bytes(PATHS.overrides)), SHA_OVERRIDES, "overrides.jsonl changed: re-pin SHA_OVERRIDES and regenerate src/body/gallery-skeletons.js on purpose");
  assert.equal(GS.inputs.stageA.sha256, SHA_A); assert.equal(GS.inputs.stageB.sha256, SHA_B); assert.equal(GS.inputs.overrides.sha256, SHA_OVERRIDES);
  if (existsSync(RD_DIR + "/stageA_skeletons.json")) { assert.equal(sha(readFileSync(RD_DIR + "/stageA_skeletons.json")), SHA_A, "RD original stage A"); assert.equal(sha(readFileSync(RD_DIR + "/stageB_skeletons.json")), SHA_B, "RD original stage B"); }
});
test("the generator throws if an input sha changes (inputs are never edited): a temp copy with one byte appended to stage A, then to stage B", async () => {
  const { mkdtempSync, mkdirSync, copyFileSync, appendFileSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { dirname, join } = await import("node:path");
  const mk = () => { const d = mkdtempSync(join(tmpdir(), "gs-")); for (const p of [PATHS.stageA, PATHS.stageB, PATHS.overrides, "src/body/skeleton.js", "src/body/joints.js"]) { mkdirSync(dirname(join(d, p)), { recursive: true }); copyFileSync(rel(p), join(d, p)); } return d; };
  const ok = mk(); assert.doesNotThrow(() => generate({ root: ok }));
  const a = mk(); appendFileSync(join(a, PATHS.stageA), " "); assert.throws(() => generate({ root: a }), /stage A|sha/i);
  const b = mk(); appendFileSync(join(b, PATHS.stageB), " "); assert.throws(() => generate({ root: b }), /stage B|sha/i);
});
test("src/body/gallery-skeletons.js is exactly what the generator writes from the pinned inputs (no hand edits, no timestamp)", () => {
  assert.equal(readFileSync(rel(PATHS.out), "utf8"), generate().text);
});
test("20 tables in the data file: stage A in the ruled order (shelton, tien, nadal), then the 17 of stage B; alcaraz and sinner are not in it", () => {
  assert.deepEqual(GS.order.slice(0, 3), STAGE_A); assert.equal(GS.order.length, 20); assert.equal(new Set(GS.order).size, 20);
  for (const id of MAIN) assert.ok(!(id in GS.entries), id + " stays on main");
  assert.equal(ALL.length, 22);
  for (const id of GS.order) assert.ok(GS.meta[id].stage === (STAGE_A.includes(id) ? "A" : "B"));
});
const OV = [["fils", "ratio.neck", 0.0864, 0.1483], ["fils", "ratio.hand", 0.0216, 0.0479], ["zverev", "ratio.hand", 0.0343, 0.0479], ["zverev", "ratio.foot", 0.0726, 0.1022],
  ["cobolli", "ratio.shoulder", 0.1312, 0.2136], ["jodar", "ratio.hand", 0.0318, 0.0479], ["nakashima", "ratio.hand", 0.035, 0.0479], ["nakashima", "ankleNeutralDeg", 37.4, 64.1]];
test("overrides layer: exactly the 8 ruled swaps, each ESTIMATED with its delivered value, applied on top of stage B only", () => {
  const lines = readFileSync(rel(PATHS.overrides), "utf8").split("\n").filter(l => l.trim()).map(l => JSON.parse(l));
  assert.equal(lines.length, 8);
  lines.forEach((o, i) => { assert.deepEqual([o.id, o.path, o.from, o.to], OV[i]); assert.equal(o.label, "ESTIMATED"); assert.ok(o.basis.length > 20); assert.equal(GS.meta[o.id].stage, "B"); });
  const B = JSON.parse(bytes(PATHS.stageB)).skeletons;
  for (const [id, path, from, to] of OV) { const get = E => path.split(".").reduce((x, k) => x[k], E); assert.equal(get(B[id]), from, id + " delivered " + path); assert.equal(get(GS.entries[id]), to, id + " after " + path); assert.ok(GS.meta[id].overrides.some(o => o.path === path && o.label === "ESTIMATED")); }
  // nothing else differs from the delivery (stage B) except these 8 values
  const diffs = []; const walk = (a, b, p) => { if (typeof a === "object" && a) for (const k of Object.keys(a)) walk(a[k], b[k], p + "." + k); else if (a !== b) diffs.push(p); };
  for (const id of Object.keys(B)) walk(B[id], GS.entries[id], id);
  assert.deepEqual(diffs.sort(), OV.map(([id, path]) => id + "." + path).sort());
  const A = JSON.parse(bytes(PATHS.stageA)).skeletons; for (const id of STAGE_A) assert.deepEqual(GS.entries[id], A[id], id + " stage A is untouched by the overrides");
  assert.throws(() => generate({ overridesText: JSON.stringify({ id: "shelton", path: "ratio.hand", from: A.shelton.ratio.hand, to: 0.0479, label: "ESTIMATED", basis: "x" }) }), /stage B/);
  assert.throws(() => generate({ overridesText: JSON.stringify({ id: "fils", path: "ratio.neck", from: 0.5, to: 0.1483, label: "ESTIMATED", basis: "x" }) }), /delivered/);
  assert.throws(() => generate({ overridesText: JSON.stringify({ id: "fils", path: "ratio.neck", from: 0.0864, to: 0.1483, label: "MEASURED", basis: "x" }) }), /ESTIMATED/);
});
test("each swap is removable by deleting its ONE line: the regenerated table then differs from the current one at exactly that key", () => {
  const lines = readFileSync(rel(PATHS.overrides), "utf8").split("\n").filter(l => l.trim());
  lines.forEach((l, i) => {
    const v = generate({ overridesText: lines.filter((_, j) => j !== i).join("\n") + "\n" }).data, [id, path, from, to] = OV[i], diffs = [];
    const walk = (a, b, p) => { if (typeof a === "object" && a) for (const k of Object.keys(a)) walk(a[k], b[k], p + "." + k); else if (a !== b) diffs.push(p); };
    for (const k of GS.order) walk(GS.entries[k], v.entries[k], k);
    assert.deepEqual(diffs, [id + "." + path], "line " + (i + 1)); assert.equal(v.entries[id].ratio && path.startsWith("ratio.") ? v.entries[id].ratio[path.slice(6)] : v.entries[id][path], from);
    void to;
  });
});
test("Fils: k from the final ratios at the 0.87 anchor is 0.9545 (0.9874 at 0.90; delivered table without the neck swap 1.0033 / 1.0379); every Fils bone is the swap-adjusted ratio x k x H", () => {
  const B = JSON.parse(bytes(PATHS.stageB)), before = BS.scaleK(B.skeletons.fils), after = BS.scaleK(GS.entries.fils);
  assert.equal(BS.NOSE_TO_ANKLE_H, 0.87);
  assert.equal(+before.toFixed(4), 1.0033); assert.equal(B.derived.fils.scaleK, 1.0379, "RD's delivered k was computed at 0.90"); assert.equal(+after.toFixed(4), 0.9545); assert.equal(GS.meta.fils.scaleKRounded4, 0.9545);
  const r = GS.entries.fils.ratio, rawChain = r.shank + r.thigh + r.trunk + r.neck * Math.cos(GS.entries.fils.neckNeutralDeg * Math.PI / 180);
  assert.ok(Math.abs(rawChain - 0.9115) < 5e-5, "RD's rawChain 0.9115 with the neck swap: " + rawChain); assert.ok(Math.abs(0.87 / rawChain - after) < 1e-12);
  const sk0 = GP._internal.skeletonFromEntry("fils", B.skeletons.fils, "delivered"), sk1 = skOf("fils");
  // HQ-20261207-001.PM.3 option B: bones in the segment table's OVERRIDE_KEYS are table fraction x H (the same for the delivered and the final table);
  // the others keep the swap-adjusted ratio x k x H rule.
  const OV = Object.fromEntries(BS.BodySegments.OVERRIDE_KEYS.map(o => [o.bone, o])), FR = BS.BodySegments.fractionsOf("fils");
  for (const k of ["trunk", "neck", "shoulder", "upperArm", "forearm", "hand", "thigh", "shank", "foot"]) {
    if (OV[k]) { for (const [sk, S] of [[sk0, B.skeletons.fils], [sk1, GS.entries.fils]]) assert.ok(Math.abs(sk.L[k] - FR[OV[k].key] * S.heightM / (OV[k].vertical ? Math.cos(S.neckNeutralDeg * Math.PI / 180) : 1)) < 1e-12, "fils " + k + " = table"); continue; }
    const dRatio = k === "neck" ? GS.entries.fils.ratio.neck / B.skeletons.fils.ratio.neck : k === "hand" ? GS.entries.fils.ratio.hand / B.skeletons.fils.ratio.hand : 1;
    assert.ok(Math.abs(sk1.L[k] / sk0.L[k] - dRatio * after / before) < 1e-12, "fils " + k);
  }
  // every pro: k is 0.87 / the standing chain, recomputed here from the pinned ratios without BodySkeleton, and equals the delivered (0.90) k x 0.87/0.90 to the 4 decimals RD delivered
  const A = JSON.parse(bytes(PATHS.stageA));
  for (const id of GS.order) {
    const S = GS.entries[id], q = S.ratio, k = 0.87 / (q.shank + q.thigh + q.trunk + q.neck * Math.cos(S.neckNeutralDeg * Math.PI / 180));
    assert.equal(GS.meta[id].scaleK, k, id + " k"); assert.equal(GS.meta[id].scaleKRounded4, +k.toFixed(4));
    if (id !== "fils") { const d = (B.derived[id] || A.derived[id]).scaleK; assert.ok(Math.abs(k - d * 0.87 / 0.90) < 1e-4, id + " k " + k + " vs delivered " + d + " x 0.87/0.90"); }
    assert.match(GS.meta[id].scaleKLabel, /^ESTIMATED \(0\.87 H nose-to-ankle anchor, range 0\.86-0\.87/); assert.match(GS.meta[id].deliveredScaleKLabel, /0\.90 H/);
  }
});
test("kept as delivered: the six ESTIMATED shoulders (0.2136), the three neck angles, the three heights; weak keys keep their labels; notes", () => {
  for (const id of ["zverev", "fils", "tiafoe", "fritz", "mensik", "kyrgios"]) { assert.equal(GS.entries[id].ratio.shoulder, 0.2136, id); assert.deepEqual(GS.meta[id].stageEstimatedKeys, ["ratio.shoulder"]); assert.equal(GS.meta[id].keyLabels["ratio.shoulder"].label, "ESTIMATED"); }
  assert.equal(GS.entries.nakashima.neckNeutralDeg, 55.8); assert.equal(GS.entries.tiafoe.neckNeutralDeg, 19.7); assert.equal(GS.entries["davidovich-fokina"].neckNeutralDeg, 21.3);
  assert.equal(GS.entries.cobolli.heightM, 1.83); assert.equal(GS.entries.jodar.heightM, 1.91); assert.equal(GS.entries["davidovich-fokina"].heightM, 1.8);
  assert.match(GS.meta.fils.notes, /Low overall, one clip/);
  for (const [id, path] of OV) void path, assert.equal(GS.meta[id].overrides.length > 0, true);
  assert.equal(GS.meta.fils.keyLabels["ratio.neck"].label, "ESTIMATED (override)"); assert.match(GS.meta.nakashima.ankleNeutralLabel, /ESTIMATED \(override/);
  assert.match(GS.meta.shelton.notes, /n=10/); assert.match(GS.meta.nadal.notes, /n=17/); assert.match(GS.meta.tien.notes, /4-11 %/);
  assert.match(GS.label, /ESTIMATED \/ low n/);
});
test("handedness: right for the roster (stage B), left only for shelton, tien, nadal; the record agrees with HANDEDNESS.lefty; bublik and cerundolo have no row, no table", () => {
  for (const id of GS.order) { assert.equal(HAND.lefty(id), STAGE_A.includes(id), id); assert.equal(GS.meta[id].rosterHand, STAGE_A.includes(id) ? "left" : "right", id); }
  for (const id of MAIN) assert.equal(HAND.lefty(id), false);
  for (const id of ["bublik", "cerundolo"]) { assert.ok(!(id in GS.entries)); assert.throws(() => HAND.lefty(id), "no handedness row: never a guessed hand"); assert.throws(() => GP.pose(POSE, 0, id, 1), e => e.code === "NO_BONE_TABLE"); }
});

// ---------------------------------------------------------------- registry semantics (isolated: clearRegistry first, restored at the end)
test("registry: NO_BONE_TABLE before registration, BAD_TABLE for every missing key (all-or-nothing), TABLE_CONFLICT when main disagrees, identical-to-main accepted, main's table used", () => {
  GP._internal.clearRegistry();
  try {
    for (const id of GS.order) assert.throws(() => GP.pose(POSE, 0, id, 1), e => e.code === "NO_BONE_TABLE", id);
    for (const id of MAIN) assert.doesNotThrow(() => GP.pose(POSE, 0, id, 1));
    assert.throws(() => GP.registerSkeletons("", GS.entries), e => e.code === "BAD_TABLE");
    const E = JSON.parse(JSON.stringify(GS.entries));
    const top = ["heightM", "heightLabel", "pelvisM", "pelvisLabel", "neckNeutralDeg", "ankleNeutralDeg", "ratio", "radiiM"];
    for (const k of top) { const t = JSON.parse(JSON.stringify({ shelton: E.shelton })); delete t.shelton[k]; assert.throws(() => GP.registerSkeletons("x", t), e => e.code === "BAD_TABLE", "missing " + k); }
    for (const k of GP._internal.RATIO_KEYS) { const t = JSON.parse(JSON.stringify({ shelton: E.shelton })); delete t.shelton.ratio[k]; assert.throws(() => GP.registerSkeletons("x", t), e => e.code === "BAD_TABLE", "missing ratio." + k); }
    for (const k of GP._internal.RADII_KEYS) { const t = JSON.parse(JSON.stringify({ shelton: E.shelton })); delete t.shelton.radiiM[k]; assert.throws(() => GP.registerSkeletons("x", t), e => e.code === "BAD_TABLE", "missing radiiM." + k); }
    { const t = JSON.parse(JSON.stringify({ shelton: E.shelton })); t.shelton.ratio.hand = null; assert.throws(() => GP.registerSkeletons("x", t), e => e.code === "BAD_TABLE"); t.shelton.ratio.hand = NaN; assert.throws(() => GP.registerSkeletons("x", t), e => e.code === "BAD_TABLE"); }
    { const t = { tien: E.tien, shelton: JSON.parse(JSON.stringify(E.shelton)) }; delete t.shelton.ratio.foot; assert.throws(() => GP.registerSkeletons("x", t), e => e.code === "BAD_TABLE"); assert.deepEqual(GP.registeredIds(), [], "all-or-nothing: tien was not registered"); }
    // main wins
    const sinnerMain = BS.SKELETONS.sinner, copy = JSON.parse(JSON.stringify({ ratio: sinnerMain.ratio, radiiM: sinnerMain.radiiM, heightM: sinnerMain.heightM, heightLabel: sinnerMain.heightLabel, pelvisM: sinnerMain.pelvisM, pelvisLabel: sinnerMain.pelvisLabel, neckNeutralDeg: sinnerMain.neckNeutralDeg, ankleNeutralDeg: sinnerMain.ankleNeutralDeg }));
    const bad = JSON.parse(JSON.stringify(copy)); bad.ratio.hand += 0.001;
    assert.throws(() => GP.registerSkeletons("x", { sinner: bad }), e => e.code === "TABLE_CONFLICT");
    assert.equal(GP.registerSkeletons("same-as-main", { sinner: copy }), 1); assert.equal(GP.tableSource("sinner"), "main skeleton.js SKELETONS");
    assert.equal(GP._internal.contextFor("sinner").sk.L.hand, BS.skeletonFor("sinner").L.hand);
    // main gains a conflicting table later: the context build re-checks
    const fake = JSON.parse(JSON.stringify(E.shelton)); GP.registerSkeletons("fake", { zzfake: fake });
    BS.SKELETONS.zzfake = Object.assign(JSON.parse(JSON.stringify(fake)), { heightM: fake.heightM + 0.01 });
    try { assert.throws(() => GP.pose(POSE, 0, "zzfake", 1), e => e.code === "TABLE_CONFLICT"); } finally { delete BS.SKELETONS.zzfake; }
    assert.throws(() => GP.tableSource("shelton"), e => e.code === "NO_BONE_TABLE", "not registered any more");
  } finally { GP._internal.clearRegistry(); GP.registerSkeletons(GS.source, GS.entries); }
  assert.equal(GP.registeredIds().length, 20); assert.equal(GP.tableSource("shelton"), GS.source); assert.equal(GP.tableSource("alcaraz"), "main skeleton.js SKELETONS");
  assert.throws(() => GP.tableSource("nobody"), e => e.code === "NO_BONE_TABLE"); assert.throws(() => GP.pose(POSE, 0, "nobody", 1), e => e.code === "NO_BONE_TABLE");
});
test("the match is untouched: nothing in skeleton.js mentions (index.html only loads it for the gallery) the registry or the data file; gallery-pose.js names no player", () => {
  for (const f of ["src/body/skeleton.js", "src/body/joints.js", "src/players/handedness.js"]) assert.ok(!/registerSkeletons|gallery-skeletons|GallerySkeletons/.test(readFileSync(rel(f), "utf8")), f);
  // locker-room round: index.html names the registry/data file only on the two gallery loader lines
  const hits = readFileSync(rel("index.html"), "utf8").split("\n").filter(l => /registerSkeletons|gallery-skeletons|GallerySkeletons/.test(l));
  assert.equal(hits.length, 2, "index.html: only the gallery script tag and the registry line");
  const code = readFileSync(rel("src/body/gallery-pose.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.ok(!new RegExp(GS.order.concat(MAIN).join("|"), "i").test(code), "no player id in gallery-pose.js code");
  const data = readFileSync(rel(PATHS.out), "utf8"); assert.ok(!/\bDate\b|Math\.random|performance\.now|document\./.test(data.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"[^"\n]*"/g, "")), "data file is data");
});

// ---------------------------------------------------------------- per pro: all 22
const U60 = Array.from({ length: 60 }, (_, i) => i / 59);
function girdleOk(id) {
  const sk = skOf(id), ctx = GP._internal.buildContext(sk, HAND.lefty(id)), c = GP.PARAMS.clavicleM, L = sk.L;
  for (const u of U60) {
    const J = GP._internal.poseWith(ctx, POSE, 0.7, u), hm = mid(J.leftHip, J.rightHip), sm = mid(J.leftShoulder, J.rightShoulder);
    const sinE = Math.sin(ctx.e0) + GP.PARAMS.breathRiseM * Math.sin(2 * Math.PI * 0.7 / GP.PARAMS.breathPeriodS) / c, e = Math.asin(sinE);
    const want = Math.sqrt((L.trunk + c * sinE) ** 2 + (c * Math.cos(e) * Math.sin(ctx.p0)) ** 2);
    assert.ok(Math.abs(len(sub(sm, hm)) - want) <= TOL, `${id} u=${u} trunk(girdle) ${len(sub(sm, hm))} vs ${want}`);
    assert.ok(Math.abs(len(sub(J.rightShoulder, J.leftShoulder)) - 2 * (ctx.scH + c * Math.cos(e) * Math.cos(ctx.p0))) <= TOL, `${id} shoulders`);
  }
  assert.ok(Math.abs(2 * ctx.scH + 2 * c - L.shoulder) <= 1e-12);
  const c0 = GP._internal.buildContext(sk, HAND.lefty(id), { shrugDeg: 0, protractionDeg: 0 });
  for (const u of U60) { const bl = BS.boneLengths(GP._internal.poseWith(c0, POSE, 0, u)); for (const [n] of BS.BONE_DEFS) assert.ok(Math.abs(bl[n] - L[BS.boneKey(n)]) <= TOL, `${id} girdle 0 ${n}`); }
}
for (const id of ALL) {
  const label = `${id} (${MAIN.includes(id) ? "main table" : "gallery-only " + GS.meta[id].stage + ", ESTIMATED/low n"}${HAND.lefty(id) ? ", lefty" : ""})`;
  test(`${label}: 13 non-girdle bones = the table within 1e-6 at 180 instants; the 3 girdle bones keep their own invariants; shrug 0 gives all 16 exact`, () => {
    const sk = skOf(id);
    for (const u of U60) for (const t of [0, 0.37, 1.9]) { const bl = BS.boneLengths(GP.pose(POSE, t, id, u));
      for (const [name] of BS.BONE_DEFS) { if (["trunk", "neck", "shoulders"].includes(name)) continue; assert.ok(Math.abs(bl[name] - sk.L[BS.boneKey(name)]) <= TOL, `${id} u=${u} ${name}`); } }
    girdleOk(id);
  });
  const viol = () => { const sk = skOf(id), rg = BS.ranges(null, HAND.lefty(id) ? "L" : "R", sk); const all = [];
    for (let i = 0; i <= 600; i++) { const u = i / 600, v = BS.violations(BS.measureAngles(GP.pose(POSE, u * GP.TURN_S, id, u), sk, { pelvisPitchDeg: 0 }), rg); if (v.length) all.push({ u, v }); }
    assert.deepEqual(all.slice(0, 2), [], `${id}: ${all.length} of 601 frames violate a joint limit (first: ${JSON.stringify(all[0])})`); };
  if (id === "fils") test(`${label}: 0 joint violations through the whole turn (601 frames)`, { todo: "FAILS: with the Fils neck override (k 0.9545 at the 0.87 anchor; 0.9874 at 0.90) the crossed forearms need shoulder adduction up to 33.57 deg > the 30 limit (96 of 601 frames; at 0.90 it was 7 of 601, 30.04-30.66 deg); the limit is not moved. Delete the one overrides line (fils ratio.neck) and he passes at 28.45 deg." }, viol);
  else test(`${label}: 0 joint violations through the whole turn (601 frames, skeleton's own violations vs joints.json)`, viol);
  test(`${label}: planted ankle drift <= 5 mm over the turn (3001 samples), toe radius constant, no toe under the floor`, () => {
    const c = GP._internal.contextFor(id), side = c.loaded === c.right ? "right" : "left"; let a0 = null, r0 = 0, maxA = 0, maxR = 0;
    for (let i = 0; i <= 3000; i++) { const J = GP.pose(POSE, 0, id, i / 3000), A = J[side + "Ankle"], T = J[side + "Toe"]; if (!a0) { a0 = [A[0], A[2]]; r0 = Math.hypot(T[0] - A[0], T[2] - A[2]); }
      maxA = Math.max(maxA, Math.hypot(A[0] - a0[0], A[2] - a0[1])); maxR = Math.max(maxR, Math.abs(Math.hypot(T[0] - A[0], T[2] - A[2]) - r0)); assert.ok(J.leftToe[1] > -1e-9 && J.rightToe[1] > -1e-9); }
    assert.ok(maxA * 1000 <= 5 && maxR <= 1e-9, `${id} drift ${maxA * 1000} mm radius ${maxR}`);
  });
  test(`${label}: deterministic (two runs byte-identical); breath <= 2 mm; racket-side forearm on top and planted foot on the racket side, from HANDEDNESS only`, () => {
    const run = () => { const o = []; for (let i = 0; i <= 120; i++) { const u = i / 120; o.push(snap(GP.pose(POSE, i * 0.05, id, u))); } return o.join("|"); };
    assert.equal(run(), run());
    let lo = 1e9, hi = -1e9; for (let i = 0; i < 2000; i++) { const J = GP.pose(POSE, i * 0.002, id, 1), d = mid(J.leftShoulder, J.rightShoulder)[1] - mid(J.leftHip, J.rightHip)[1]; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    assert.ok(hi - lo <= 0.002 + 1e-12, "breath " + (hi - lo));
    const J = GP.pose(POSE, 0, id, 1), lefty = HAND.lefty(id), lead = lefty ? "left" : "right", other = lefty ? "right" : "left";
    assert.ok(J[lead + "Wrist"][2] > J[other + "Wrist"][2] + 0.05, `${id}: ${lead} (racket-side) forearm on top`);
    assert.ok(lefty ? J.leftAnkle[0] < 0 && J.rightAnkle[0] > 0 : J.rightAnkle[0] > 0 && J.leftAnkle[0] < 0);
    assert.ok(lefty ? J.leftAnkle[0] < J.rightAnkle[0] && J.leftAnkle[0] < 0 : J.rightAnkle[0] > 0);
  });
  if (HAND.lefty(id)) test(`${label}: exact x-mirror (1e-9, every joint, sides swapped) of the SAME table built as a righty`, () => {
    const sk = skOf(id), L = GP._internal.buildContext(sk, true), R = GP._internal.buildContext(sk, false), swap = n => n.replace(/^left/, "§").replace(/^right/, "left").replace(/^§/, "right");
    for (let i = 0; i <= 240; i++) { const t = i * 4 / 240, l = GP._internal.poseWith(L, POSE, t, 1), r = GP._internal.poseWith(R, POSE, t, 1);
      for (const n of GP._internal.JOINT_NAMES) for (let k = 0; k < 3; k++) assert.ok(Math.abs(l[swap(n)][k] - (k === 0 ? -r[n][k] : r[n][k])) < 1e-9, `${id} t=${t} ${n}`); }
  });
}
// HQ-20261207-001.PM.3 option B re-pin: with the neck (headNeck), upper arm, trunk, thigh and shank from the segment table, the neck swap no longer sets a length
// and Fils has 0 violations with or without it (was 96 violations, 33.57 deg, before the table; d59648c). MEASURED, phaseB/tools/fils-shoulder.mjs.
test("fils, cause pinned: the delivered table (no neck swap) and the final table both have 0 violations over 601 frames (max adduction 14.44 / 14.51 deg, segment table r4); the limit is not moved", () => {
  const B = JSON.parse(bytes(PATHS.stageB)).skeletons, sk0 = GP._internal.skeletonFromEntry("fils", B.fils, "delivered"), c0 = GP._internal.buildContext(sk0, false), rg0 = BS.ranges(null, "R", sk0);
  let n0 = 0, m0 = 0; for (let i = 0; i <= 600; i++) { const u = i / 600, A = BS.measureAngles(GP._internal.poseWith(c0, POSE, u * GP.TURN_S, u), sk0, { pelvisPitchDeg: 0 }); n0 += BS.violations(A, rg0).length; for (const s of ["left", "right"]) m0 = Math.max(m0, A[s + "Shoulder"].adductionAcross); }
  assert.equal(n0, 0); assert.ok(Math.abs(m0 - 14.442) < 0.01, "delivered max adduction " + m0);
  const sk1 = skOf("fils"), rg1 = BS.ranges(null, "R", sk1); let n1 = 0, m1 = 0; for (let i = 0; i <= 600; i++) { const u = i / 600, A = BS.measureAngles(GP.pose(POSE, u * GP.TURN_S, "fils", u), sk1, { pelvisPitchDeg: 0 }); n1 += BS.violations(A, rg1).length; for (const s of ["left", "right"]) m1 = Math.max(m1, A[s + "Shoulder"].adductionAcross); }
  assert.equal(n1, 0); assert.ok(Math.abs(m1 - 14.506) < 0.01, "overridden max adduction " + m1); assert.equal(rg1.rightShoulder.adductionAcross[1] ?? JSON.stringify(rg1.rightShoulder.adductionAcross), 30);
  // removing only the neck line (one overrides line) restores 0 violations
  const lines = readFileSync(rel(PATHS.overrides), "utf8").split("\n").filter(l => l.trim()).filter(l => !(l.includes('"fils"') && l.includes('ratio.neck'))), v = generate({ overridesText: lines.join("\n") + "\n" }).data;
  const sk2 = GP._internal.skeletonFromEntry("fils", v.entries.fils, "no neck swap"), c2 = GP._internal.buildContext(sk2, false), rg2 = BS.ranges(null, "R", sk2); let n2 = 0;
  for (let i = 0; i <= 600; i++) { const u = i / 600; n2 += BS.violations(BS.measureAngles(GP._internal.poseWith(c2, POSE, u * GP.TURN_S, u), sk2, { pelvisPitchDeg: 0 }), rg2).length; }
  assert.equal(n2, 0); assert.equal(v.entries.fils.ratio.hand, 0.0479, "the hand swap stays");
});
test("no per-frame allocation with registered tables: no GC event over 300k pose() calls on shelton, nadal, fils, zverev (positive control allocates)", async () => {
  const gcCount = async fn => { let n = 0; const ob = new PerformanceObserver(l => { n += l.getEntries().length; }); ob.observe({ entryTypes: ["gc"] }); fn(); await new Promise(r => setTimeout(r, 50)); n += ob.takeRecords().length; ob.disconnect(); return n; };
  const ids = ["shelton", "nadal", "fils", "zverev"]; for (const id of ids) GP.prepare(id);
  const outs = ids.map(id => GP.pose(POSE, 0, id, 0.5)); assert.equal(GP.pose(POSE, 9, "shelton", 0.2), outs[0], "same preallocated output per player"); assert.notEqual(outs[0], outs[1]);
  const run = n => { let s = 0; for (let i = 0; i < n; i++) { const k = i & 7; s += GP.pose(POSE, 0.5, "shelton", 0.25).nose[0] + GP.pose(POSE, 1.5, "nadal", 0.5).nose[0] + GP.pose(POSE, 2, "fils", 0.75).leftWrist[0] + GP.pose(POSE, k, "zverev", 1).rightAnkle[0] + GP.pose(POSE, 3, "shelton", 0).rightToe[0]; } return s; };
  run(20000);
  // HQ-20261207-001.PM.7 (Kyle signed off). Two flake causes, both in the harness, none in pose(): (1) the control's arrays never escaped, so once TurboFan optimizes the pass, escape analysis removes the allocation (MEASURED 5 KB/pass warm vs 24.4 MB with the escaping store below) and a large young generation absorbs what is left, so the control read 0; (2) gc entries can still be queued when the 50 ms wait ends, and were then dropped by disconnect() or delivered to the NEXT window's observer: takeRecords() in gcCount flushes them.
  // The control now allocates by construction: same 300k-array pass, arrays kept in a 1024-slot ring (they escape), repeated until a GC has been seen or it has allocated 4x the current new space (PASS_BYTES = 24e6, MEASURED 24.4 MB/pass by the sampling heap profiler, 26.3 MB by scavenges x semi-space). The assertion is still control > 0; 300k pose() calls, events === 0 and best-of-5 are unchanged.
  const KEEP = new Array(1024), PASS_BYTES = 24e6, newSpaceBytes = () => v8.getHeapSpaceStatistics().find(sp => sp.space_name === "new_space").space_size;
  let control = 0, allocated = 0;
  do { control += await gcCount(() => { let s = 0; for (let i = 0; i < 300000; i++) { const v = [i, i + 1, i + 2, i + 3]; KEEP[i & 1023] = v; s += v[1]; } return s; }); allocated += PASS_BYTES; } while (control === 0 && allocated < 4 * newSpaceBytes());
  let events = Infinity; for (let k = 0; k < 5 && events > 0; k++) events = Math.min(events, await gcCount(() => run(60000)));
  assert.ok(control > 0); assert.equal(events, 0, "GC events during 300k pose() calls");
});
