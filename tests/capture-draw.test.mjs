// HQ-20261207-001.PM.17b (player-artist) — the capture draw goes through the helper (Kyle's ruling A, stacked on PM.17a).
// The REAL game page (tests/game-page-rig.mjs: every <script> of index.html in a node vm), the joint limits loaded as in the browser.
// Covers: G1 (every live capture draw fits with no throw, through the index.html call sites), the ported poseToWorld rules (parity
// within 1e-9 m: z clamp, depth only when measuredDepth, knees forward, scale/lift), the frame index of a blend, guardFlip in the real
// flipAt (double flip throws), a W for the wrong court end / reused / copied, a packFrame throw voiding the whole frame, buffers, the
// lefty mirror equal to PM.12's mirrored Alcaraz, the hold() exemption, and the tie-break capture in court metres.
// Run: node --test tests/capture-draw.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadPage, ROOT } from "./game-page-rig.mjs";
const SP = (await import("../src/players/segment-paint.js")).default;
const TOL = 1e-9;   // GAME-DESIGN (the order's parity bound, metres)

function page(seed = 3) {
  const pg = loadPage({ seed });
  pg.run(`BodyJoints.use(${readFileSync(ROOT + "datasets/anatomy/joints.json", "utf8")})`);
  pg.run(`globalThis.__fit = []; globalThis.__fw0 = BodySkeleton.fitWorld;
    BodySkeleton.fitWorld = function (i, player, p, W, mo, o) { const site = o && o.stateless ? "toss" : "frame";
      try { const r = __fw0.apply(this, arguments); __fit.push({ id: player.id, side: player.side, site, ok: r != null }); return r; }
      catch (e) { __fit.push({ id: player.id, side: player.side, site, ok: false, code: e.code || e.name }); throw e; } };`);
  return pg;
}
// put player `side` (0 near / 1 far) on serve with pro `id`, serve number `no`; optional clip override (a page expression for the motion)
const seeded = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function serve(pg, id, side, no = 1, clipExpr = null) {
  pg.ctx.Math.random = seeded(1234);   // the same serve type and rally draws for every serve compared
  const o = id === "sinner" ? "alcaraz" : "sinner", you = side === 0 ? id : o, opp = side === 0 ? o : id;
  pg.run(`startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "${you}", firstServer: ${side}, opponentId: "${opp}" })`); pg.down("Escape");
  pg.run(`cancelServe(); rally = null; for (const p of pos) { p.motion = null; p.hitServe = false; } S.server = ${side};
    globalThis.__orig = globalThis.__orig || {}; for (const k in __orig) SERVE_MOTIONS[k] = __orig[k];
    ${clipExpr ? `__orig["${id}"] = SERVE_MOTIONS["${id}"]; { const c = ${clipExpr}; SERVE_MOTIONS["${id}"] = { first: c, second: c }; }` : ""}
    startRally(${no});`);
}
const run = (pg, i, each) => { for (let k = 0; k < 1500 && pg.run(`!!pos[${i}].motion`); k++) { pg.run(`stepMotion(${i}, 1 / 60)`); if (each) each(k); } };
const MIRROR = `(m => { const sw = k => k.startsWith("left") ? "right" + k.slice(4) : k.startsWith("right") ? "left" + k.slice(5) : k;
  const sa = a => { if (!a) return a; const o = {}; for (const k in a) o[k.replace(/_(left|right)$/, (x, s) => s === "left" ? "_right" : "_left")] = a[k]; return o; };
  return { ...m, hand: m.hand === "R" ? "L" : "R", head: m.head && m.head.map(h => [h[0], -h[1], h[2], -(h[3] ?? 0)]),
    frames: m.frames.map(f => { const J = f.joints || f.j, O = {}; for (const k in J) { const v = J[k]; O[sw(k)] = { ...v, x: -v.x }; } return { ...f, joints: O, j: undefined, act: sa(f.act) }; }) }; })`;

test("G1: every live capture draw fits with no throw — 22 pros x both ends, the frame site (stepMotion) and the toss site, through index.html", t => {
  const pg = page(), ids = pg.json("ROSTER.map(r => r.id)"); assert.equal(ids.length, 22);
  const cells = new Map();
  for (const id of ids) for (const side of [0, 1]) {
    pg.run("__fit.length = 0"); serve(pg, id, side, 1); run(pg, side);
    const f = pg.json("__fit").filter(x => x.id === id);
    for (const site of ["frame", "toss"]) {
      const s = f.filter(x => x.site === site), bad = s.filter(x => !x.ok);
      assert.ok(s.length > 0, `${id} side ${side}: the ${site} site was reached`);
      assert.equal(bad.length, 0, `${id} side ${side} ${site}: ${bad.length} fits threw or returned null (${JSON.stringify(bad[0])})`);
      cells.set(`${id}|${side}|${site}`, s.length);
    }
  }
  assert.equal(cells.size, 88, "22 pros x 2 ends x 2 sites");
  t.diagnostic(`G1 MEASURED: ${cells.size}/88 (pro, end, site) cells, ${[...cells.values()].reduce((a, b) => a + b, 0)} fits, 0 throws, 0 null`);
});

test("ported rules: helper W equals the old poseToWorld W within 1e-9 m on every frame of all 44 live clips at both ends — z clamp, depth only when measuredDepth, knees forward, scale/lift (each rule exercised)", t => {
  const pg = page();
  // The live serves are flat (sideOn supplies depth). The poetry clip still exercises the measured-depth rule; it is not the serve the game plays.
  pg.run(`globalThis.__POETRY = (() => { const window = { SERVE_MOTIONS: {} }; ${readFileSync(ROOT + "src/serve/motion/alcaraz-poetry.js", "utf8")}; return window.SERVE_MOTIONS.alcaraz.first; })()`);
  const r = pg.json(`(() => {
    const ids = ROSTER.map(r => r.id), st = { n: 0, max: 0, clamp: 0, clampMax: 0, depth: 0, depthMax: 0, flatY: 0, flatYMax: 0, knee: 0, kneeMax: 0, scaled: 0, lifted: 0 }, tg = capTarget();
    const save = PLAYERS.map(P => ({ id: P.id, side: P.side }));
    for (const id of ids) for (const side of ["near", "far"]) for (const role of ["first", "second"]) {
      const m = SERVE_MOTIONS[id][role]; PLAYERS[0] = { ...PLAYERS[0], id, side, heightM: ROSTER.find(r => r.id === id).heightM };
      const p = { x: 0.4, y: side === "near" ? -11.9 : 11.9 }, H = visHeight(PLAYERS[0]);
      const sc = !SCALE_KEEP[id] ? bodyScale(m) : 1, lift = groundLift(m); if (sc !== 1) st.scaled++; if (lift) st.lifted++;
      for (let k = 0; k < m.frames.length; k++) { const t = m.frames[k].t + (k % 3) * 0.004;   // on and between captured frames
        const pose = motionPose(m, t), old = poseToWorld(0, { x: p.x, y: p.y, motion: { m, t, flip: 1 } }, pose, t), W = captureWorld(0, p, m, t, tg);
        for (const n of CaptureCourt.JOINT_NAMES) { const a = old[n], b = W[n];
          for (const c of ["x", "y", "z"]) { const d = Math.abs(a[c] - b[c]); st.n++; if (!(d <= st.max)) st.max = d; }
          if ((pose[n][1] + lift) * sc * H < 0) { st.clamp++; st.clampMax = Math.max(st.clampMax, Math.abs(a.z - b.z)); }
          if (m.measuredDepth && pose[n][2]) { st.depth++; st.depthMax = Math.max(st.depthMax, Math.abs(a.y - b.y)); }
          if (!m.measuredDepth && !/Knee$/.test(n)) { st.flatY++; st.flatYMax = Math.max(st.flatYMax, Math.abs(a.y - b.y)); }
          if (!m.measuredDepth && /Knee$/.test(n) && a.y !== p.y) { st.knee++; st.kneeMax = Math.max(st.kneeMax, Math.abs(a.y - b.y)); } } } }
    if (globalThis.__POETRY && __POETRY.measuredDepth) {
      const m = __POETRY; PLAYERS[0] = { ...PLAYERS[0], id: "alcaraz", side: "near", heightM: 1.83 };
      const p = { x: 0.4, y: -11.9 };
      for (let k = 0; k < m.frames.length; k += 4) { const t = m.frames[k].t, pose = motionPose(m, t);
        const old = poseToWorld(0, { x: p.x, y: p.y, motion: { m, t, flip: 1 } }, pose, t), W = captureWorld(0, p, m, t, tg);
        for (const n of CaptureCourt.JOINT_NAMES) { const a = old[n], b = W[n];
          for (const c of ["x", "y", "z"]) { const d = Math.abs(a[c] - b[c]); st.n++; if (!(d <= st.max)) st.max = d; }
          if (pose[n][2]) { st.depth++; st.depthMax = Math.max(st.depthMax, Math.abs(a.y - b.y)); } } }
    }
    save.forEach((s, k) => Object.assign(PLAYERS[k], s));
    return st; })()`);
  assert.ok(r.n > 300000, "coordinates compared: " + r.n);
  assert.ok(r.max <= TOL, `max |helper - poseToWorld| ${r.max} m over ${r.n} coordinates`);
  assert.ok(r.clamp > 0 && r.clampMax <= TOL, `z clamp: ${r.clamp} clamped coordinates, max ${r.clampMax}`);
  assert.ok(r.depth > 0 && r.depthMax <= TOL, `measuredDepth: ${r.depth} depth coordinates, max ${r.depthMax}`);
  assert.ok(r.flatY > 0 && r.flatYMax <= TOL, `flat clips carry no depth: ${r.flatY} coordinates, max ${r.flatYMax}`);
  assert.ok(r.knee > 0 && r.kneeMax <= TOL, `knees forward: ${r.knee} moved knees, max ${r.kneeMax}`);
  assert.ok(r.scaled > 0 && r.lifted > 0, `scale/lift exercised: ${r.scaled} scaled, ${r.lifted} lifted clips`);
  t.diagnostic("ported-rule parity MEASURED: " + JSON.stringify(r));
});

test("ported rules, mirrored clip: helper W (names swapped to his anatomy) equals poseToWorld with flipAt -1 under the partner name, within 1e-9 m, flat and measured-depth clips", t => {
  const pg = page();
  const r = pg.json(`(() => { const tg = capTarget(), st = { n: 0, max: 0, sameNameMax: 0 }, save = { ...PLAYERS[0] };
    for (const [id, src] of [["shelton", "alcaraz"], ["nadal", "zverev"], ["tien", "fils"]]) for (const side of ["near", "far"]) {
      PLAYERS[0] = { ...PLAYERS[0], id, side, heightM: ROSTER.find(r => r.id === id).heightM };
      const m = SERVE_MOTIONS[src].first, p = { x: -0.3, y: side === "near" ? -11.9 : 11.9 };
      for (let k = 0; k < m.frames.length; k += 2) { const t = m.frames[k].t + 0.003, pose = motionPose(m, t);
        const game = poseToWorld(0, { ...p, motion: { m, t, flip: -1 } }, pose, t), W = captureWorld(0, p, m, t, tg);
        for (const n of CaptureCourt.JOINT_NAMES) { const g = game[CaptureCourt.JOINT_NAMES[CaptureCourt.PARTNER[CaptureCourt.INDEX[n]]]];
          for (const c of ["x", "y", "z"]) { const d = Math.abs(W[n][c] - g[c]); st.n++; if (!(d <= st.max)) st.max = d; }
          if (n === "leftWrist") st.sameNameMax = Math.max(st.sameNameMax, Math.hypot(W[n].x - game[n].x, W[n].y - game[n].y)); } } }
    Object.assign(PLAYERS[0], save); return st; })()`);
  assert.ok(r.n > 10000);
  assert.ok(r.max <= TOL, `mirrored parity max ${r.max} m over ${r.n} coordinates`);
  assert.ok(r.sameNameMax > 0.1, "the names really are swapped (same-name offset " + r.sameNameMax + " m)");
  t.diagnostic("mirrored parity MEASURED: " + JSON.stringify(r));
});

test("frame index of a blend: motionFrameIndex is the NEAREST captured frame of motionPose's bracket (k-1 for u < 0.5, k for u >= 0.5); packFrame names it", () => {
  const pg = page();
  const r = pg.json(`(() => { const m = SERVE_MOTIONS.zverev.first, fr = m.frames, out = [];
    for (const k of [1, 5, fr.length - 2]) { const a = fr[k - 1].t, c = fr[k].t;
      out.push([motionFrameIndex(m, a), k - 1], [motionFrameIndex(m, c), k], [motionFrameIndex(m, a + (c - a) * 0.49), k - 1], [motionFrameIndex(m, a + (c - a) * 0.5), k], [motionFrameIndex(m, a + (c - a) * 0.51), k]); }
    out.push([motionFrameIndex(m, fr[0].t - 1), 0], [motionFrameIndex(m, fr[fr.length - 1].t + 1), fr.length - 1]);
    const k = 7, t = (fr[k - 1].t + fr[k].t) / 2 + 1e-6, pose = motionPose(m, t); delete pose.leftKnee;
    let msg = null; try { CaptureCourt.packFrame(pose, 1, new Float64Array(CaptureCourt.LEN), motionFrameIndex(m, t)); } catch (e) { msg = e.code + " " + e.message; }
    return { out, msg }; })()`);
  for (const [got, want] of r.out) assert.equal(got, want);
  assert.match(r.msg, /^MISSING_JOINT .*frame 7 is missing joint leftKnee/);
});

test("double flip throws: the real flipAt calls CaptureCourt.guardFlip — flipAt / poseToWorld on a live helper-space motion throw DOUBLE_FLIP; a motion without helper world is untouched", () => {
  const pg = page(); serve(pg, "zverev", 0, 1); pg.run("stepMotion(0, 1 / 60)");
  assert.ok(pg.run("CaptureCourt.isCourtJoints(pos[0].motion.world)"), "the live W is helper space");
  assert.equal(pg.run(`(() => { try { flipAt(0, pos[0].motion, pos[0].motion.t); return "no throw"; } catch (e) { return e.code; } })()`), "DOUBLE_FLIP");
  assert.equal(pg.run(`(() => { try { poseToWorld(0, pos[0], motionPose(pos[0].motion.m, pos[0].motion.t)); return "no throw"; } catch (e) { return e.code; } })()`), "DOUBLE_FLIP");
  assert.equal(pg.run(`flipAt(0, { m: pos[0].motion.m, flip: -1 }, 0)`), -1, "no helper world: flipAt returns mo.flip");
  assert.ok(/CaptureCourt\.guardFlip\(/.test(pg.run("String(flipAt)")), "flipAt's source calls guardFlip");
});

test("wrong court end, reuse and copies never pass silently: fitCapture throws WRONG_SIDE / WRONG_POSITION / REFIT; a copy of W or a hand-built W throws NOT_HELPER_SPACE", () => {
  const pg = page(); serve(pg, "shelton", 1, 1); pg.run("stepMotion(1, 1 / 60)");
  const code = e => pg.run(`(() => { try { ${e}; return "no throw"; } catch (x) { return x.code || x.message; } })()`);
  assert.equal(code(`fitCapture(1, pos[1].motion.world, pos[1].motion, {})`), "REFIT", "the frame's W is already fitted");
  pg.run(`captureWorld(1, pos[1], pos[1].motion.m, pos[1].motion.t, capSlot(1).W)`);
  assert.equal(code(`(() => { PLAYERS[1].side = "near"; try { return fitCapture(1, capSlot(1).W.obj, pos[1].motion, {}); } finally { PLAYERS[1].side = "far"; } })()`), "WRONG_SIDE");
  assert.equal(code(`(() => { const y = pos[1].y; pos[1].y += 0.5; try { return fitCapture(1, capSlot(1).W.obj, pos[1].motion, {}); } finally { pos[1].y = y; } })()`), "WRONG_POSITION");
  assert.equal(code(`BodySkeleton.fitWorld(1, PLAYERS[1], pos[1], { ...capSlot(1).W.obj }, pos[1].motion, {})`), "NOT_HELPER_SPACE", "a copy is not helper space");
  // a W built for the FAR end by hand (tagged by courtJoints) while he stands at the near end: not built by captureWorld -> NOT_HELPER_SPACE
  assert.equal(code(`(() => { const CC = CaptureCourt, T = CC.transformFor(CC.makeTransform(), "shelton", "near", "L", pos[1].x, pos[1].y, 1.9), cap = new Float64Array(CC.LEN), out = new Float64Array(CC.LEN);
      CC.packFrame(motionPose(pos[1].motion.m, 0.5), 1, cap, 3); return fitCapture(1, CC.courtJoints(CC.toCourt(cap, T, out), {}, 3, "alcaraz"), pos[1].motion, {}); })()`), "NOT_HELPER_SPACE");
  assert.ok(pg.run(`fitCapture(1, capSlot(1).W.obj, pos[1].motion, { H: visHeight(PLAYERS[1]) }) != null`), "the right W still fits");
});

test("a packFrame throw voids the WHOLE frame: no W, no figure, no racket, no shadow, the fit refused; the next good frame draws again", () => {
  const pg = page(); serve(pg, "zverev", 0, 1); pg.run("stepMotion(0, 1 / 60); stepMotion(0, 1 / 60)");
  pg.run(`globalThis.__mp0 = motionPose; globalThis.__drop = true; motionPose = function (m, t) { const p = __mp0(m, t); if (__drop && m === pos[0].motion.m) delete p.rightWrist; return p; };
    globalThis.__dcf = 0; globalThis.__dcf0 = drawCapturedFigure; drawCapturedFigure = function () { __dcf++; return __dcf0.apply(this, arguments); };
    globalThis.__rk = 0; globalThis.__dr0 = drawRacket; drawRacket = function () { __rk++; return __dr0.apply(this, arguments); };`);
  const before = pg.json(`[pos[0].motion.t, ball.x, ball.y, ball.z]`);
  pg.run(`stepMotion(0, 1 / 60); drawPlayer(0, pos[0], swing[0]); drawShadows();`);
  const r = pg.json(`({ world: pos[0].motion.world, inv: pos[0].motion.invalid, dcf: __dcf, rk: __rk, valid: capSlot(0).W.meta.valid, ball: [ball.x, ball.y, ball.z] })`);
  assert.equal(r.world, null); assert.ok(r.inv && /MISSING_JOINT|missing joint rightWrist/.test(r.inv.message) && Number.isInteger(r.inv.frame), JSON.stringify(r.inv));
  assert.equal(r.dcf, 0, "no captured figure drawn"); assert.equal(r.rk, 0, "no racket drawn"); assert.equal(r.valid, false, "the target is void");
  assert.deepEqual(r.ball, before.slice(1), "nothing of the frame was applied (ball untouched)");
  assert.equal(pg.run(`(() => { try { fitCapture(0, capSlot(0).W.obj, pos[0].motion, {}); return "no throw"; } catch (e) { return e.code; } })()`), "NOT_HELPER_SPACE");
  pg.run(`__drop = false; stepMotion(0, 1 / 60); drawPlayer(0, pos[0], swing[0]);`);
  assert.ok(pg.run("pos[0].motion.world && !pos[0].motion.invalid && __dcf === 1"), "the next good frame is drawn");
});

test("buffers: preallocated per player, never aliased, refilled in place (same objects every frame); toCourt refuses an aliased call", () => {
  const pg = page(); serve(pg, "nadal", 1, 1);
  pg.run("stepMotion(1, 1 / 60); globalThis.__s = capSlot(1); globalThis.__ids = [__s.W.cap, __s.W.court, __s.W.obj, __s.W.obj.leftKnee, __s.C.cap, __s.J.court];");
  for (let k = 0; k < 120 && pg.run("!!pos[1].motion"); k++) pg.run("stepMotion(1, 1 / 60)");
  assert.ok(pg.run("__ids.every((v, k) => v === [__s.W.cap, __s.W.court, __s.W.obj, __s.W.obj.leftKnee, __s.C.cap, __s.J.court][k])"), "the same buffers and joint objects after 120 frames");
  assert.ok(pg.run("new Set([__s.W.cap, __s.W.court, __s.C.cap, __s.C.court, __s.J.cap, __s.J.court].map(b => b.buffer)).size === 6"), "six distinct ArrayBuffers: input and output never share memory");
  assert.equal(pg.run(`(() => { try { CaptureCourt.toCourt(__s.W.cap, __s.W.T, __s.W.cap); return "no throw"; } catch (e) { return e.code; } })()`), "ALIASED");
});

test("tie-break capture is the helper's court metres of this frame (+ the same jump/travel), only for a measured-depth clip; segmentsInDrawOrder receives it", () => {
  const pg = page();
  pg.run(`globalThis.__POETRY = (() => { const window = { SERVE_MOTIONS: {} }; ${readFileSync(ROOT + "src/serve/motion/alcaraz-poetry.js", "utf8")}; return window.SERVE_MOTIONS.alcaraz.first; })()`);
  serve(pg, "alcaraz", 0, 1, "__POETRY");
  pg.run(`globalThis.__seen = []; globalThis.__sdo = BodySkeleton.segmentsInDrawOrder; BodySkeleton.segmentsInDrawOrder = function (J, cam, r, o) { __seen.push(!!(o && o.capture)); return __sdo.apply(this, arguments); };`);
  let checked = 0, maxd = 0;
  for (let k = 0; k < 400 && pg.run("!!pos[0].motion"); k++) {
    pg.run("stepMotion(0, 1 / 60)"); if (!pg.run("!!pos[0].motion")) break;
    if (k % 20) continue;
    const d = pg.json(`(() => { const s = capSlot(0), cj = captureJoints(0, pos[0].motion), dir = 1; let mx = 0;
      CaptureCourt.JOINT_NAMES.forEach((n, j) => { mx = Math.max(mx, Math.abs(cj[n][0] - s.W.court[3 * j]), Math.abs(cj[n][1] - (s.W.court[3 * j + 1] + s.trFwd * dir)), Math.abs(cj[n][2] - (s.W.court[3 * j + 2] + s.trUp))); });
      drawPlayer(0, pos[0], swing[0]); return mx; })()`);
    maxd = Math.max(maxd, d); checked++;
  }
  assert.ok(checked > 5); assert.equal(maxd, 0);
  assert.ok(pg.json("__seen").length > 0 && pg.json("__seen").every(Boolean), "every painted measured-depth frame passes the capture");
  serve(pg, "alcaraz", 0, 1); pg.run("stepMotion(0, 1 / 60)");
  assert.equal(pg.run("captureJoints(0, pos[0].motion)"), null, "the live Alcaraz serve is a flat clip");
  serve(pg, "zverev", 0, 1); pg.run("stepMotion(0, 1 / 60)");
  assert.equal(pg.run("captureJoints(0, pos[0].motion)"), null, "a flat clip has no depth opinion");
});

test("(b) lefties: Shelton, Tien and Nadal's on-screen racket wrist on Alcaraz's real serve through the helper mirror equals PM.12's mirrored Alcaraz (x -> -x, L <-> R, hand L) within 1e-9 m, every frame, both ends", t => {
  const pg = page();
  // PM.12's clip: alcaraz-poetry.js (the page itself replaces it with alcaraz-tracked.js), loaded into the page realm untouched
  pg.run(`globalThis.__POETRY = (() => { const window = { SERVE_MOTIONS: {} }; ${readFileSync(ROOT + "src/serve/motion/alcaraz-poetry.js", "utf8")}; return window.SERVE_MOTIONS.alcaraz.first; })()`);
  assert.equal(pg.run("__POETRY.id"), "alcaraz_poetry_in_motion_first");
  const cases = [];
  for (const id of ["shelton", "tien", "nadal"]) for (const side of [0, 1]) cases.push([id, side, "__POETRY"]);
  cases.push(["nadal", 0, "SERVE_MOTIONS.alcaraz.first"], ["shelton", 1, "SERVE_MOTIONS.zverev.first"]);   // the live tracked clip (muscle groups) and a flat clip with a head track
  for (const [id, side, src] of cases) {
    const trace = clip => { serve(pg, id, side, 1, clip); const out = [];
      run(pg, side, () => { const w = pg.json(`(() => { const W = pos[${side}].motion && pos[${side}].motion.world; return W ? [W.leftWrist.x, W.leftWrist.y, W.leftWrist.z, W.rightWrist.z, W._head ? W._head.yaw : 0, W._head ? W._head.roll || 0 : 0, (W._act || {}).quad_left || 0, (W._act || {}).quad_right || 0] : null; })()`); if (w) out.push(w); });
      return out; };
    const viaHelper = trace(src), pm12 = trace(`${MIRROR}(${src})`);
    assert.ok(viaHelper.length > 100 && viaHelper.length === pm12.length, `${id} ${src}: ${viaHelper.length} vs ${pm12.length} frames`);
    let mx = 0, mh = 0; viaHelper.forEach((a, k) => { for (let q = 0; q < 3; q++) mx = Math.max(mx, Math.abs(a[q] - pm12[k][q])); for (let q = 4; q < 8; q++) mh = Math.max(mh, Math.abs(a[q] - pm12[k][q])); });
    assert.ok(mx <= TOL, `${id} side ${side}: racket (left) wrist differs by ${mx} m`);
    assert.ok(mh <= TOL, `${id} side ${side}: the head turn / muscle groups differ by ${mh} (they must go through the same mirror)`);
    t.diagnostic(`(b) MEASURED ${id} side ${side} ${src}: ${viaHelper.length} frames, max wrist diff ${mx} m, head/act diff ${mh}`);
    const top = Math.max(...viaHelper.map(a => a[2])), other = Math.max(...viaHelper.map(a => a[3]));
    assert.ok(top > other + 0.1, `${id}: the racket wrist (highest at contact) is his LEFT hand: left ${top.toFixed(3)} m vs right ${other.toFixed(3)} m`);
  }
});

test("hold(): the 20 mm exemption applies ONLY to a pair with both a tieBreak and a capture", () => {
  const st = { pairs: new Map([["leftShank|leftThigh", { far: "leftThigh", near: "leftShank" }]]) };
  const pr = { far: "leftShank", near: "leftThigh", meanDepthGap: 0.003 };
  const tb = { ...pr, tieBreak: { drawnGapM: 0.003, captureGapM: -0.04, from: "capture overlap", flipped: true } };
  const clone = () => ({ pairs: new Map(st.pairs) });
  assert.equal(SP.hold(clone(), [tb], SP.HYST_M, { leftThigh: [0, 0, 0] })[0].held, false, "tieBreak + capture: not held");
  assert.equal(SP.hold(clone(), [tb], SP.HYST_M, null)[0].held, true, "tieBreak without capture: held as before");
  assert.equal(SP.hold(clone(), [pr], SP.HYST_M, { leftThigh: [0, 0, 0] })[0].held, true, "capture without tieBreak: held as before");
  assert.equal(SP.hold(clone(), [pr], SP.HYST_M)[0].held, true, "neither: held as before");
});

test("tie-break through SegmentPaint.order (PM.11 Ryan's 333, top-down): with the capture, the capture's thigh-over is painted even when last frame held calf-over (the exemption); the same frame without the capture stays held", async () => {
  const { createRequire } = await import("node:module"), vm = await import("node:vm");
  const require = createRequire(import.meta.url), SK = require("../src/body/skeleton.js");
  require("../src/body/joints.js").use(JSON.parse(readFileSync(ROOT + "datasets/anatomy/joints.json", "utf8")));
  const c = { window: { SERVE_MOTIONS: {} } }; c.window.window = c.window; vm.createContext(c);
  vm.runInContext(readFileSync(ROOT + "src/serve/motion/alcaraz-poetry.js", "utf8"), c);
  const m = c.window.SERVE_MOTIONS.alcaraz.first, sk = SK.skeletonFor("alcaraz"), cam = SK.orthoCamera([0, -1, 0], [0, 0, 1]);
  const J = SK.solveMotion(m, sk, { mode: "direction" })[333].joints, C = Object.fromEntries(Object.entries(SK.frameToLocal(m.frames[333], sk.heightM)).filter(([, v]) => v));
  const yk = J.rightKnee[1], calfOver = Object.fromEntries(Object.entries(J).map(([k, v]) => [k, [v[0], yk - 20 * (v[1] - yk), v[2]]]));   // PM.11's flip20 capture
  const legOf = o => o.names.indexOf("rightShank") > o.names.indexOf("rightThigh") ? "S" : "T";
  const pairOf = o => o.pairs.find(p => [p.far, p.near].sort().join() === "rightShank,rightThigh");
  const frame = (player, cap) => SP.order(J, cam, sk.radiiM, { player, view: "t", camKey: "top", motion: m, capture: cap });
  const p1 = frame(901, calfOver); assert.equal(legOf(p1), "S", "primed: calf over (the flip20 capture)");
  const tb = frame(901, C), pr = pairOf(tb);
  assert.ok(pr.tieBreak && pr.meanDepthGap < SP.HYST_M, "decided by the tie-break inside the 20 mm hold band (gap " + pr.meanDepthGap + " m)");
  assert.equal(pr.held, false); assert.equal(legOf(tb), "T", "the capture's thigh-over is painted (exempt from the hold)");
  frame(902, calfOver); const noCap = SP.order(J, cam, sk.radiiM, { player: 902, view: "t", camKey: "top", motion: m });
  assert.ok(!pairOf(noCap).tieBreak, "no capture: no tie-break");
  assert.equal(pairOf(noCap).held, true); assert.equal(legOf(noCap), "S", "no capture: the 20 mm hold keeps last frame's calf-over, as before PM.17b");
});

test("AMEND: a live fit error names the player — REFIT and NOT_HELPER_SPACE on Shelton's live W, and a non-finite court frame (courtJoints gets the roster id)", t => {
  const pg = page();
  serve(pg, "shelton", 0, 1);
  for (let k = 0; k < 30; k++) pg.run("stepMotion(0, 1 / 60)");
  const err = expr => pg.json(`(() => { try { ${expr}; return null; } catch (e) { return { code: e.code || e.name, message: e.message }; } })()`);
  // 1. REFIT: the frame site already fitted this W this frame
  const refit = err("fitCapture(0, pos[0].motion.world, pos[0].motion, { H: visHeight(PLAYERS[0]) })");
  // 2. fitWorld itself on a copy of the live W (not helper space)
  const copy = err("BodySkeleton.fitWorld(0, PLAYERS[0], pos[0], { ...pos[0].motion.world }, pos[0].motion, { H: visHeight(PLAYERS[0]) })");
  // 3. a non-finite court position reaches courtJoints through the live chain (captureWorld in stepMotion): it must name him
  //    (the position itself is checked by transformFor first, BAD_TRANSFORM; a NaN ground lift gets past packFrame and the transform)
  const nf = err("globalThis.__gl = groundLift; groundLift = () => NaN; try { stepMotion(0, 1 / 60); } finally { groundLift = __gl; }");
  for (const [nm, e, code] of [["refit", refit, "REFIT"], ["copy", copy, "NOT_HELPER_SPACE"], ["non-finite", nf, "NON_FINITE"]]) {
    assert.ok(e, `${nm}: threw`);
    assert.equal(e.code, code, `${nm}: ${JSON.stringify(e)}`);
    assert.match(e.message, /\bshelton\b/, `${nm}: the message names the player: ${e.message}`);
    t.diagnostic(`${nm} MEASURED: ${e.code}: ${e.message}`);
  }
  assert.doesNotMatch(nf.message, /\(not given\)/, "courtJoints got the id from the live caller");
});
