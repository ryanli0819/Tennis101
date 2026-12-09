// HQ-20261207-001.PM.16 — CAPTURE <-> COURT (src/body/capture-court.js). Pure and allocation-free; not wired into index.html or segment-paint.
// Run: node --test src/body/test/capture-court.test.mjs
// Real data: every frame of every roster clip (roster-serves.js, 22 pros) and Alcaraz's poetry serve (alcaraz-poetry.js), loaded in a vm as src/body/test/lefty-backleg.test.mjs does.
// Who is a left-hander comes ONLY from HANDEDNESS.lefty(id). The no-GC test runs the PM.10 way (tests/racket-reach.test.mjs r5): a child node with
// --single-threaded --min/--max-semi-space-size=1 --expose-gc (a leak of 40 B per call costs >= 10 scavenges), gc 'gc' PerformanceObserver entries, best of 5 windows,
// a positive control that allocates, checksums in a Float64Array.
import { test as nodeTest } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { PerformanceObserver } from "node:perf_hooks";
import v8 from "node:v8";
import vm from "node:vm";
const CHILD = !!process.env.CC_ALLOC_CHILD, test = CHILD ? () => {} : nodeTest;   // child mode: run only the allocation loops
const require = createRequire(import.meta.url);
const CC = require("../capture-court.js"), HAND = require("../../players/handedness.js");
const win = (() => { const c = { window: { ROSTER: [] } }; c.window.window = c.window; vm.createContext(c);
  for (const f of ["sinner-serve.js", "roster-serves.js", "alcaraz-poetry.js"]) vm.runInContext(readFileSync(new URL("../../serve/motion/" + f, import.meta.url), "utf8"), c);
  return c.window; })();
const MOT = win.SERVE_MOTIONS, HEIGHT = Object.fromEntries(win.ROSTER.map(p => [p.id, p.heightM]));   // SOURCED heights (roster-serves.js)
const LEFTIES = HAND.ids.filter(id => HAND.lefty(id)), RIGHTIES = HAND.ids.filter(id => !HAND.lefty(id));
const frames = m => m.frames.map(f => f.joints || f.j);
const pack = (j, H, k = 0) => CC.packFrame(j, H, new Float64Array(CC.LEN), k);   // k = the frame's index in its clip (for packFrame's error message)
const swap = n => n.startsWith("left") ? "right" + n.slice(4) : n.startsWith("right") ? "left" + n.slice(5) : n;
const bits = x => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x); return b.getBigUint64(0); };
const same = (a, b) => Number.isNaN(a) ? Number.isNaN(b) : bits(a) === bits(b);   // bitwise (so -0 !== +0); NaN is NaN (its payload is the engine's)
// every real frame: [id, clipName, hand tag, flat metres]
const REAL = []; for (const id of HAND.ids) for (const name of Object.keys(MOT[id])) { const m = MOT[id][name]; frames(m).forEach((j, k) => REAL.push({ id, name, k, hand: m.hand, flat: pack(j, HEIGHT[id], k) })); }

test("layout: the 26 joints are the game's SERVE_JOINTS in order; the L/R partner table is an involution that pairs left with right and leaves the midline joints alone; every roster clip has every joint", () => {
  assert.deepEqual([...CC.JOINT_NAMES], [...win.SERVE_JOINTS]);
  assert.equal(CC.N, 26); assert.equal(CC.LEN, 78);
  for (let j = 0; j < CC.N; j++) { const q = CC.PARTNER[j], n = CC.JOINT_NAMES[j]; assert.equal(CC.PARTNER[q], j, n + ": partner of partner");
    assert.equal(CC.JOINT_NAMES[q], swap(n), n + " <-> " + swap(n)); }
  assert.equal(CC.JOINT_NAMES.filter((n, j) => CC.PARTNER[j] === j).join(), "nose,head,neck,chest,pelvis,root");
  assert.ok(REAL.length > 1000, "real frames: " + REAL.length);
  for (const f of REAL) for (let i = 0; i < CC.LEN; i++) assert.ok(Number.isFinite(f.flat[i]), `${f.id} ${f.name}: a roster clip has all 26 joints, finite`);
});

// r3: the script-tag order of index.html (path can be given in CC_INDEX_HTML for a mutant copy). Returns the document positions of the three tags.
const INDEX_HTML = process.env.CC_INDEX_HTML ? process.env.CC_INDEX_HTML : new URL("../../../index.html", import.meta.url);
// r3 r1: HTML comments are blanked first (a tag inside <!-- ... --> is not loaded by the browser; multi-line comments too): every character of a comment is replaced by a space,
// newlines kept, so the positions below are still positions in the original document.
const stripComments = html => html.replace(/<!--[\s\S]*?-->/g, c => c.replace(/[^\n]/g, " "));
const scriptPos = (html, file) => { const re = new RegExp('<script\\s[^>]*src="' + file.replace(/[.]/g, "\\.") + '(\\?[^"]*)?"', "g"), out = [], doc = stripComments(html); let m; while ((m = re.exec(doc)) !== null) out.push(m.index); return out; };
function scriptOrder(html) { const h = scriptPos(html, "src/players/handedness.js"), c = scriptPos(html, "src/body/capture-court.js"), k = scriptPos(html, "src/body/skeleton.js");
  return { h, c, k, ok: h.length === 1 && c.length === 1 && k.length === 1 && h[0] < c[0] && c[0] < k[0] }; }
test("BAD_TRANSFORM names the player: transformFor(T, id, ...) with a NaN or +-Infinity position, lift or yaw throws BAD_TRANSFORM with \"(player <id>)\" in the message; the transform is not written", () => {
  const T = CC.setTransform(CC.makeTransform(), 1, 2, 0, 1, false, 3), snap = JSON.stringify(T);
  for (const id of ["shelton", "alcaraz"]) for (const bad of [NaN, Infinity, -Infinity]) for (const [x, y, z] of [[bad, 0, 0], [0, bad, 0], [0, 0, bad]]) {
    assert.throws(() => CC.transformFor(T, id, "near", "R", x, y, 1, z), e => e instanceof CC.CaptureCourtError && e.code === "BAD_TRANSFORM" && e.message.includes("(player " + id + ")"), `${id} ${bad}`); }
  for (const bad of [NaN, Infinity]) assert.throws(() => CC.setTransform(T, bad, 0, 0, 1, false, 0, "tien"), e => e.code === "BAD_TRANSFORM" && e.message.includes("(player tien)"));
  assert.throws(() => CC.setTransform(T, NaN, 0, 0, 1, false), e => e.code === "BAD_TRANSFORM" && !/player/.test(e.message), "a caller with no id gets the old message (setTransform is not the game's per-player call)");
  assert.equal(JSON.stringify(T), snap, "a rejected transform is left as it was");
});

test("script order: index.html loads capture-court.js AFTER handedness.js and BEFORE skeleton.js (one tag each); the file reads no clock, no random, no page globals but its UMD root and HANDEDNESS, and names no player", () => {
  const o = scriptOrder(readFileSync(INDEX_HTML, "utf8"));
  assert.ok(o.ok, `script order in ${INDEX_HTML}: handedness.js at ${JSON.stringify(o.h)}, capture-court.js at ${JSON.stringify(o.c)}, skeleton.js at ${JSON.stringify(o.k)} (need exactly one of each, in that order)`);
  // r3 r1: restores the r3-dropped check. src/players/segment-paint.js must not name capture-court or CaptureCourt (MEASURED on r3r1 + 17b: 0 mentions).
  const SEG_PAINT = process.env.CC_SEGMENT_PAINT ? process.env.CC_SEGMENT_PAINT : new URL("../../players/segment-paint.js", import.meta.url);
  const segSrc = readFileSync(SEG_PAINT, "utf8"), segHits = (segSrc.match(/capture-court|CaptureCourt/g) || []).length;
  assert.equal(segHits, 0, `${SEG_PAINT}: src/players/segment-paint.js must not name capture-court or CaptureCourt (${segHits} mentions)`);
  const src = readFileSync(new URL("../capture-court.js", import.meta.url), "utf8"), code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const bad of [/\bDate\b/, /Math\.random/, /performance\.now/, /document\./, /setTimeout|setInterval|requestAnimationFrame/, /\bwindow\.(?!SERVE)/]) assert.ok(!bad.test(code), String(bad));
  for (const id of HAND.ids) assert.ok(!new RegExp('["\']' + id + '["\']').test(code), "no player id in the code: " + id);
  assert.ok(!/\blefty\s*[:=]|\[\s*["'](shelton|tien|nadal)/.test(code), "no hard-coded list of left-handers");
  assert.ok(/HAND\.lefty\(id\)/.test(code), "the mirror comes from HANDEDNESS.lefty(id)");
});

test("(a) the identity transform returns the input exactly (bitwise): every real frame, and the awkward doubles (-0, NaN, +-Infinity, a subnormal, the largest finite); toCapture(identity) returns it back", () => {
  const T = CC.setTransform(CC.makeTransform(), 0, 0, 0, 1, false), out = new Float64Array(CC.LEN), back = new Float64Array(CC.LEN);
  assert.equal(T.identity, true);
  const check = (cap, tag) => { CC.toCourt(cap, T, out);
    for (let j = 0; j < CC.N; j++) { const o = 3 * j; assert.ok(same(out[o], cap[o]) && same(out[o + 1], cap[o + 2]) && same(out[o + 2], cap[o + 1]), tag + " " + CC.JOINT_NAMES[j]); }
    CC.toCapture(out, T, back); for (let i = 0; i < CC.LEN; i++) assert.ok(same(back[i], cap[i]), tag + " back " + i); };
  // the only change is the fixed axis relabel (capture y up, z forward -> court y along, z up): court x = capture x, court y = capture z, court z = capture y
  for (const f of REAL) check(f.flat, f.id + " " + f.name);
  const odd = new Float64Array(CC.LEN).map((_, i) => [-0, NaN, Infinity, -Infinity, 5e-324, Number.MAX_VALUE, 1 / 3, -2.5][i % 8]);
  check(odd, "awkward doubles");
  // not identity: any change of position, yaw, scale or mirror leaves the fast path
  for (const [x, y, yaw, k, m] of [[1e-9, 0, 0, 1, false], [0, 0, 1e-9, 1, false], [0, 0, 0, 1 + 2.3e-16, false], [0, 0, 0, 1, true], [0, 0, Math.PI, 1, false]]) assert.equal(CC.setTransform(CC.makeTransform(), x, y, yaw, k, m).identity, false);
});

test("(b) mirrored lefty: Alcaraz's real capture, a left-hander's own transform from HANDEDNESS: x negated, L<->R swapped; his own clips and every right-hander are NOT mirrored", () => {
  assert.deepEqual([...LEFTIES].sort(), ["nadal", "shelton", "tien"], "HANDEDNESS.lefty says so (SOURCED, handedness.js)");
  const POETRY = MOT.alcaraz.first, sample = frames(POETRY).filter((_, k) => k % 7 === 0), out = new Float64Array(CC.LEN), T = CC.makeTransform();
  assert.equal(POETRY.hand, "R"); assert.equal(HAND.lefty("alcaraz"), false);
  for (const id of LEFTIES) { const H = HEIGHT[id];
    assert.equal(CC.mirrorFor(id, "R"), true, id + ": a right-hand clip is mirrored for him");
    assert.equal(CC.mirrorFor(id, "L"), false, id + ": his own (left-hand) clip is not");
    for (const j of sample) { const cap = pack(j, H);
      CC.transformFor(T, id, "near", POETRY.hand, 0, 0, 1); assert.equal(T.mirror, true);
      CC.toCourt(cap, T, out);
      for (let k = 0; k < CC.N; k++) { const n = CC.JOINT_NAMES[k], q = CC.INDEX[swap(n)];   // my output joint n is the mirror image of the capture's PARTNER joint
        assert.ok(out[3 * k] === -cap[3 * q], `${id} ${n}: court x is minus the partner's x (x negated, L<->R swapped)`);
        assert.equal(out[3 * k + 1], cap[3 * q + 2], `${id} ${n}: depth kept`); assert.equal(out[3 * k + 2], cap[3 * q + 1], `${id} ${n}: height kept`); }
      // the racket arm: the right-hander's racket wrist (rightWrist, on his right) is the lefty's LEFT wrist, on the other side of the body
      assert.ok(out[3 * CC.INDEX.leftWrist] === -cap[3 * CC.INDEX.rightWrist] && out[3 * CC.INDEX.rightWrist] === -cap[3 * CC.INDEX.leftWrist]);
      // the body stays anatomical (his right shoulder is on his right) because the names were swapped with the mirror: shoulder width is the same, right minus left keeps its sign
      assert.equal(Math.sign(out[3 * CC.INDEX.rightShoulder] - out[3 * CC.INDEX.leftShoulder]), Math.sign(cap[3 * CC.INDEX.rightShoulder] - cap[3 * CC.INDEX.leftShoulder]), id + ": right shoulder stays on his right"); }
    // his own real clips (hand tag L, all three) are not mirrored: only the court transform is applied
    for (const name of Object.keys(MOT[id])) { const m = MOT[id][name]; assert.equal(m.hand, "L", id + " " + name + ": his clip's hand tag agrees with HANDEDNESS");
      assert.equal(CC.transformFor(T, id, "near", m.hand, 0, 0, 1).mirror, false);
      for (const j of frames(m).filter((_, k) => k % 5 === 0)) { const cap = pack(j, H); CC.toCourt(cap, T, out);
        for (let k = 0; k < CC.N; k++) { assert.ok(same(out[3 * k], cap[3 * k]) && same(out[3 * k + 1], cap[3 * k + 2]), id + " " + name + " " + CC.JOINT_NAMES[k] + ": not mirrored, not swapped"); } } }
  }
  for (const id of RIGHTIES) { assert.equal(CC.mirrorFor(id, "R"), false, id + ": a right-hander is not mirrored by his own clip"); assert.equal(CC.mirrorFor(id, "L"), true, id + ": a left-hand clip would be (the serveFlip rule)");
    for (const name of Object.keys(MOT[id])) assert.equal(MOT[id][name].hand, "R", id + " " + name); }
  for (const j of sample) { const cap = pack(j, HEIGHT.alcaraz); CC.transformFor(T, "alcaraz", "near", "R", 0, 0, 1); CC.toCourt(cap, T, out);
    for (let k = 0; k < CC.N; k++) assert.ok(same(out[3 * k], cap[3 * k]), "alcaraz " + CC.JOINT_NAMES[k] + ": x not negated, no L<->R swap"); }
  // the lefty mirror equals the PM.12 recipe (lefty-backleg.test.mjs mirrorClip: x -> -x, left <-> right) on the same real frames
  for (const j of sample) { const M = {}; for (const n in j) { const v = j[n]; M[swap(n)] = { ...v, x: -v.x }; }
    const want = pack(M, HEIGHT.shelton), cap = pack(j, HEIGHT.shelton); CC.transformFor(T, "shelton", "near", "R", 0, 0, 1); CC.toCourt(cap, T, out);
    for (let k = 0; k < CC.N; k++) { assert.ok(out[3 * k] === want[3 * k] && out[3 * k + 1] === want[3 * k + 2] && out[3 * k + 2] === want[3 * k + 1], "PM.12 mirrorClip: " + CC.JOINT_NAMES[k]); } }
  assert.throws(() => CC.mirrorFor("nobody", "R"), /no sourced handedness/);   // no default hand
  assert.throws(() => CC.mirrorFor("alcaraz", "X"), e => e.code === "BAD_HAND");
  assert.throws(() => CC.mirrorFor("alcaraz", undefined), e => e.code === "BAD_HAND");
});

// the far end and the screen flip. The game's poseToWorld (index.html, cut out as src/players/handedness.test.mjs does) is the reference.
const gameChain = players => { const html = readFileSync(new URL("../../../index.html", import.meta.url), "utf8"), grab = re => { const m = html.match(re); assert.ok(m, String(re)); return m[0]; };
  const src = [grab(/function handed\(P\) \{[\s\S]*?\n\}/), grab(/const handSign = P => [^\n]*/), grab(/function frameJoints\(f\)[^\n]*/), grab(/function jointVec\(j\) \{[\s\S]*?\n\}/),
    grab(/function poseToWorld\(i, p, pose, t\) \{[\s\S]*?\n\}/), grab(/function serveFlip\(i, m\) \{[\s\S]*?\n\}/), grab(/function flipAt\(i, mo, t\) \{[\s\S]*?\n\}/), grab(/function motionPose\(m, t\) \{[\s\S]*?\n\}/),
    grab(/const SCALE_KEEP = [^\n]*/), grab(/function bodyScale\(m\) \{[\s\S]*?\n\}/), grab(/function groundLift\(m\) \{[\s\S]*?\n\}/), grab(/const HEIGHT_CONTRAST = [^\n]*/), grab(/const visHeight = P => [^\n]*/)].join("\n");
  const ctx = { HANDEDNESS: HAND, PLAYERS: players, console, Math }; vm.createContext(ctx);
  // r3: 17b's flipAt calls CaptureCourt.guardFlip, so the lifted chain needs CaptureCourt, as index.html loads it (after HANDEDNESS). No assertion changes.
  vm.runInContext(readFileSync(new URL("../capture-court.js", import.meta.url), "utf8"), ctx);
  vm.runInContext(src + "\nthis.api = { poseToWorld, serveFlip, bodyScale, groundLift, visHeight };", ctx); return ctx.api; };
// signed volume of four GEOMETRIC points of the body (root, right shoulder, nose, racket-side wrist as named in the CAPTURE): its sign changes under a mirror, never under a rotation.
// After a mirror the same geometric point carries the partner's name, so it is read at the partner's index.
const VOL_SRC = ["root", "rightShoulder", "nose", "rightWrist"];
const vol = (a, ix) => { const P = i => [a[3 * ix[i]], a[3 * ix[i] + 1], a[3 * ix[i] + 2]], [o, p, q, r] = [0, 1, 2, 3].map(P), u = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], v = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], w = [r[0] - o[0], r[1] - o[1], r[2] - o[2]];
  return u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0]); };
const chir = (cap, out, mirror) => { const src = VOL_SRC.map(n => CC.INDEX[n]), dst = src.map(i => mirror ? CC.PARTNER[i] : i), vc = vol(cap, src), vo = vol(out, dst);
  return Math.abs(vc) < 1e-4 ? 0 : Math.sign(vo) * Math.sign(vc); };   // 0 = the four points are nearly coplanar in this frame: skipped

test("the far end is a ROTATION, never a second mirror: chirality is unchanged by yaw and position, flipped only by the mirror flag; and poseToWorld (the game's own chain) agrees at both ends, with and without its flip", () => {
  const out = new Float64Array(CC.LEN), T = CC.makeTransform(), sample = REAL.filter((f, k) => k % 97 === 0);
  let ref = 0, checked = 0;   // the sign relation of the near end, yaw 0, no mirror (the capture axes -> court axes relabel itself is one fixed reflection)
  for (const f of sample) { CC.setTransform(T, 0, 0, 0, 1, false); CC.toCourt(f.flat, T, out); ref = chir(f.flat, out, false); if (ref) break; }
  assert.notEqual(ref, 0);
  for (const f of sample) for (const yaw of [0, Math.PI, Math.PI / 2, 0.37, 2.9, -1.2]) for (const mirror of [false, true]) {
    CC.setTransform(T, 3.1, -11.2, yaw, 1.07, mirror, 0.05); CC.toCourt(f.flat, T, out); const c = chir(f.flat, out, mirror); if (!c) continue; checked++;
    assert.equal(c, mirror ? -ref : ref, `${f.id} yaw ${yaw.toFixed(2)} mirror ${mirror}: a rotation (the far end, any yaw) keeps the body's handedness, only the mirror flag flips it`); }
  assert.ok(checked > 100, "frames/transforms with a measurable volume: " + checked);
  // the game: near (y < 0) and far (y > 0), a pro with his own clip (flip +1) and one with a clip of the other hand (flip -1, x only, names kept)
  const probes = [["alcaraz", "R"], ["shelton", "R"], ["shelton", "L"], ["alcaraz", "L"]]; let worst = 0, n = 0, depthN = 0;
  for (const [id, hand] of probes) for (const side of ["near", "far"]) {
    const clip = hand === "R" ? MOT.alcaraz.first : MOT.shelton.first, players = [{ id, side, heightM: HEIGHT[id] }], api = gameChain(players), P = players[0];
    const mo = { m: clip, t: 0, flip: api.serveFlip(0, clip) }, h = api.visHeight(P), sc = SCALE_KEEPS(api, id, clip), lift = api.groundLift(clip), p = { x: 1.3, y: side === "near" ? -11.9 : 11.9, motion: mo };
    assert.equal(mo.flip === -1, CC.mirrorFor(id, clip.hand), `${id}/${hand}: the game's flip is -1 exactly where mirrorFor says mirror`);
    for (const j of frames(clip).filter((_, k) => k % 6 === 0)) {
      const pose = {}; for (const k in j) pose[k] = [j[k].x, j[k].y, j[k].z];
      const W = api.poseToWorld(0, p, pose, 0), cap = CC.packFrame(j, 1, new Float64Array(CC.LEN), 0);   // capture in body heights; the scale below carries h x sc
      CC.transformFor(T, id, side, clip.hand, p.x, p.y, h * sc, lift * h * sc); CC.toCourt(cap, T, out);
      for (const nme in W) { const q = mo.flip === -1 ? CC.INDEX[swap(nme)] : CC.INDEX[nme];   // the game keeps the clip's names; mine are the player's own anatomy: mine[partner(n)] = game[n]
        const g = W[nme]; worst = Math.max(worst, Math.abs(out[3 * q] - g.x)); if (clip.measuredDepth) { worst = Math.max(worst, Math.abs(out[3 * q + 1] - g.y)); depthN++; } if (g.z > 0) worst = Math.max(worst, Math.abs(out[3 * q + 2] - g.z)); n++; } } }
  assert.ok(n > 1000 && depthN > 300, "compared joints: " + n + ", with depth: " + depthN);
  assert.ok(worst < 1e-9, "court x, y, z of every joint vs poseToWorld: worst " + worst + " m");
});
function SCALE_KEEPS(api, id, clip) { return id === "sinner" || id === "alcaraz" ? 1 : api.bodyScale(clip); }

test("(c) round trip court -> capture -> court within 0.1 mm: every real frame of every pro, 12 non-trivial transforms (near and far, odd yaws, scales, lifts, mirrored and not)", () => {
  const TF = [[0, -11.9, 0, 1, false, 0], [0, 11.9, Math.PI, 1, false, 0], [4.1, -3.3, 0.37, 0.93, false, 0.04], [-2.7, 8.8, 2.1, 1.08, true, 0], [1.5, 0.2, -1.2, 1.9, true, 0.3], [-4, 5, 4.9, 0.55, false, -0.2],
    [3.2, -11.9, Math.PI / 2, 1.02, true, 0.01], [-3.2, 11.9, -Math.PI / 2, 0.98, false, 0], [10.97, -23.77, 6.1, 1.0, true, 0], [0.001, 0.001, 1e-5, 1 + 1e-9, false, 0], [50, -40, 3.0, 1.2, true, 0.5], [-0.5, 0.5, 1.5707963, 1.0, true, 0]];
  const A = CC.makeTransform(), B = CC.makeTransform(), court = new Float64Array(CC.LEN), cap = new Float64Array(CC.LEN), back = new Float64Array(CC.LEN); let worst = 0, n = 0;
  for (let r = 0; r < REAL.length; r += 3) { const f = REAL[r];   // every 3rd real frame (about a third of them), every pro
    for (let t = 0; t < TF.length; t++) { const a = TF[t], b = TF[(t + 5) % TF.length];
      CC.setTransform(A, a[0], a[1], a[2], a[3], a[4], a[5]); CC.setTransform(B, b[0], b[1], b[2], b[3], b[4], b[5]);
      CC.toCourt(f.flat, A, court);                       // a court joint set (the start of the round trip)
      CC.toCapture(court, B, cap); CC.toCourt(cap, B, back);   // court -> capture -> court, under a different transform
      for (let i = 0; i < CC.LEN; i++) { worst = Math.max(worst, Math.abs(back[i] - court[i])); n++; }
      CC.toCapture(court, A, cap); for (let i = 0; i < CC.LEN; i++) worst = Math.max(worst, Math.abs(cap[i] - f.flat[i])); } }   // and capture -> court -> capture returns the real frame
  assert.ok(n > 100000, "numbers compared: " + n);
  assert.ok(worst < 1e-4, "worst round-trip error " + worst + " m (limit 0.1 mm = 1e-4 m)");
  assert.ok(worst < 1e-9, "(MEASURED far below the limit) " + worst);
});

test("r1: packFrame THROWS on a missing joint (the joint's name and the frame index in the message), never writes 0 or NaN; positive control: one joint deleted from a real frame", () => {
  const m = MOT.shelton.first, k = 7, j = frames(m)[k], out = new Float64Array(CC.LEN).fill(42);
  assert.doesNotThrow(() => CC.packFrame(j, HEIGHT.shelton, out, k), "the real frame is complete");
  for (const name of ["leftToe", "nose", "root", "rightWrist"]) {   // positive control: delete ONE joint from a real frame (a copy; the clip is untouched)
    const cut = { ...j }; delete cut[name]; out.fill(42);
    assert.throws(() => CC.packFrame(cut, HEIGHT.shelton, out, k), e => e instanceof CC.CaptureCourtError && e.code === "MISSING_JOINT" && e.message.includes(name) && e.message.includes("frame " + k), name);
    for (let i = 0; i < 3; i++) { const v = out[3 * CC.INDEX[name] + i]; assert.ok(v === 42, name + ": nothing written as 0 or NaN for the missing joint (" + v + ")"); } }
  for (const bad of [{ x: 0.1, y: 0.2 }, { x: 0.1, y: NaN, z: 0 }, { x: 0.1, y: 0.2, z: null }, [0.1, 0.2], null, { x: "0.1", y: 0.2, z: 0 }]) {   // a missing or non-finite coordinate is a missing joint too
    const cut = { ...j, leftHeel: bad }; assert.throws(() => CC.packFrame(cut, HEIGHT.shelton, out, 11), e => e.code === "MISSING_JOINT" && e.message.includes("leftHeel") && e.message.includes("frame 11"), JSON.stringify(bad)); }
  assert.throws(() => CC.packFrame(j, HEIGHT.shelton, out), e => e.code === "BAD_FRAME_INDEX");
  assert.throws(() => CC.packFrame(j, HEIGHT.shelton, out, -1), e => e.code === "BAD_FRAME_INDEX");
  assert.throws(() => CC.packFrame(j, 0, out, k), e => e.code === "BAD_SCALE");
  assert.throws(() => CC.packFrame(undefined, 1, out, k), e => e.code === "MISSING_JOINT" && e.message.includes("frame " + k));
});

test("errors, never a fallback: bad scale, mirror not a boolean, aliasing, short arrays, unknown side", () => {
  const T = CC.makeTransform(), a = new Float64Array(CC.LEN), b = new Float64Array(CC.LEN);
  for (const k of [0, -1, NaN, Infinity, "1", undefined]) assert.throws(() => CC.setTransform(T, 0, 0, 0, k, false), e => e.code === "BAD_SCALE", String(k));
  for (const m of [undefined, 0, 1, "L", null]) assert.throws(() => CC.setTransform(T, 0, 0, 0, 1, m), e => e.code === "BAD_MIRROR", String(m));
  assert.throws(() => CC.setTransform(T, NaN, 0, 0, 1, false), e => e.code === "BAD_TRANSFORM"); assert.throws(() => CC.setTransform(T, 0, 0, Infinity, 1, false), e => e.code === "BAD_TRANSFORM");
  assert.throws(() => CC.toCourt(a, T, a), e => e.code === "ALIASED"); assert.throws(() => CC.toCapture(a, T, a), e => e.code === "ALIASED");
  assert.throws(() => CC.toCourt(new Float64Array(77), T, b), e => e.code === "BAD_LENGTH"); assert.throws(() => CC.toCourt(a, T, new Float64Array(10)), e => e.code === "BAD_LENGTH");
  assert.throws(() => CC.yawForSide("left"), e => e.code === "BAD_SIDE"); assert.equal(CC.yawForSide("near"), 0); assert.equal(CC.yawForSide("far"), Math.PI);
  // a yaw of a multiple of PI/2 is exact (no 1e-16 leak into the far end's x, y)
  CC.setTransform(T, 0, 0, Math.PI, 1, false); assert.equal(T.s, 0); assert.equal(T.c, -1); CC.setTransform(T, 0, 0, Math.PI / 2, 1, false); assert.equal(T.c, 0); assert.equal(T.s, 1);
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// (d) NO ALLOCATION PER CALL — 300k toCourt + 300k toCapture calls with no GC event; a positive control that allocates must see GC.
const ACC = new Float64Array(1);   // checksums in a typed array: a `let s += double` in a hot loop boxes a HeapNumber per iteration (MEASURED in PM.10), which would be the test's own garbage
const gcEvents = async fn => { let n = 0; const ob = new PerformanceObserver(l => { n += l.getEntries().length; }); ob.observe({ entryTypes: ["gc"] }); fn(); await new Promise(r => setTimeout(r, 60)); n += ob.takeRecords().length; ob.disconnect(); return n; };
async function allocChild() {
  const pool = [], caps = [];
  for (const [x, y, yaw, k, m] of [[0, -11.9, 0, 1, false], [0, 11.9, Math.PI, 1, false], [4.1, -3.3, 0.37, 0.93, false], [-2.7, 8.8, 2.1, 1.08, true], [1.5, 0.2, -1.2, 1.9, true], [-4, 5, 4.9, 0.55, false], [3.2, -11.9, 1.57, 1.02, true], [0, 0, 0, 1, false]])
    pool.push(CC.setTransform(CC.makeTransform(), x, y, yaw, k, m, 0.01));
  for (let i = 0; i < 16; i++) caps.push(REAL[(i * 523) % REAL.length].flat);
  const court = new Float64Array(CC.LEN), back = new Float64Array(CC.LEN);
  let moved = 0;
  const run = n => { for (let i = 0; i < n; i++) { const T = pool[i & 7], c = caps[i & 15]; CC.toCourt(c, T, court); CC.toCapture(court, T, back);
    ACC[0] += court[3] + back[4]; if ((i & 255) === 3 && (court[3] === c[3] && court[4] === c[4] || !(Math.abs(back[4] - c[4]) < 1e-9))) moved++; } return ACC[0]; };   // `moved` counts sampled calls where the transform did NOT apply (T3 moves a joint) or did not round-trip: must be 0
  run(60000);   // warm: compile, shapes
  const settle = async () => { v8.setFlagsFromString("--expose-gc"); const gc = vm.runInNewContext("gc"); gc(); gc(); await new Promise(r => setTimeout(r, 150)); };
  let events = Infinity; for (let k = 0; k < 5 && events > 0; k++) { await settle(); events = Math.min(events, await gcEvents(() => run(300000))); }   // 300k toCourt + 300k toCapture per window
  // positive control: the same loop with one fresh Float64Array(78) per call kept in a ring (it escapes: escape analysis cannot remove it), 75k calls = about 52 MB of garbage
  const KEEP = new Array(1024), allocating = (c, T, o, i) => { KEEP[i & 1023] = new Float64Array(CC.LEN); return CC.toCourt(c, T, o); };
  await settle();
  const control = await gcEvents(() => { for (let i = 0; i < 75000; i++) { allocating(caps[i & 15], pool[i & 7], court, i); ACC[0] += court[3]; } return ACC[0]; });
  return { events, control, moved, calls: 300000, semiMiB: 1 };
}
if (CHILD) { const r = await allocChild(); console.log("CC_ALLOC_RESULT " + JSON.stringify(r)); process.exit(0); }
// V8's concurrent JIT/OSR can inflate GC counts in a test loop (MEASURED 1-5 % flake in PM.10); --single-threaded pins it. Not a product-code allowance.
test("(d) no allocation per call: 300k toCourt + 300k toCapture calls, no GC event, in a 1 MiB semi-space single-threaded child; the positive control (one allocation per call) sees GC", () => {
  const r = spawnSync(process.execPath, ["--single-threaded", "--min-semi-space-size=1", "--max-semi-space-size=1", "--expose-gc", fileURLToPath(import.meta.url)],
    { env: { ...process.env, CC_ALLOC_CHILD: "1", NODE_OPTIONS: "" }, encoding: "utf8", timeout: 240000 });
  const m = /CC_ALLOC_RESULT (.*)/.exec(r.stdout || ""); assert.ok(m, "allocation child failed: " + (r.stderr || "").slice(-600) + " " + (r.stdout || "").slice(-300));
  const res = JSON.parse(m[1]);
  assert.equal(res.moved, 0, "the loop really transforms and round-trips (" + res.moved + " sampled calls did not)");
  assert.ok(res.control >= 8, "positive control: 75k calls that allocate saw " + res.control + " GC events (need >= 8)");
  assert.equal(res.events, 0, "GC events during 300k toCourt + 300k toCapture calls");
});
