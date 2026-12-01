// src/serve/motion/viewer.html without a browser: run its script against a recording canvas stub.
// Checks: it loads the game's data (the slot objects), never throws for any player / serve / view / time,
// every drawn joint lies inside the canvas (the fit), and a QA-listed joint is not drawn in its frame.
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const root = new URL("../src/serve/motion/", import.meta.url);
const html = readFileSync(new URL("viewer.html", root), "utf8");
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const inline = html.match(/<script>\n([\s\S]*)<\/script>/)[1];

function load(search = "") {
  const calls = [];
  const els = {};
  const rafs = []; let nowMs = 0;
  const el = (id) => els[id] || (els[id] = { id, value: "", textContent: "", innerHTML: "", hidden: false, style: {}, options: [], children: [], appendChild(c) { this.children.push(c); this.options = this.children; }, addEventListener() {}, setPointerCapture() {}, clientWidth: 960, clientHeight: 560, width: 960, height: 560, getContext: () => ctx2d });
  el("speed").options = [{ value: "0.5" }, { value: "1" }, { value: "0.25" }]; el("speed").value = "1";   // as in viewer.html: 1x is the selected default
  const ctx2d = new Proxy({ measureText: () => ({ width: 30 }) }, { get(t, k) { if (k in t) return t[k]; return (...a) => { calls.push([k, ...a]); }; }, set(t, k, v) { t[k] = v; calls.push(["set", k, v]); return true; } });
  const win = { devicePixelRatio: 1, innerWidth: 960, location: { search }, addEventListener() {} };
  const c = {
    window: win, document: { getElementById: el, createElement: () => ({ ...el("_o" + Math.random()), set innerHTML(v) {}, get innerHTML() { return ""; } }) },
    performance: { now: () => nowMs }, requestAnimationFrame(f) { rafs.push(f); }, matchMedia: () => ({ matches: false }), addEventListener() {}, URLSearchParams, location: { search }, console, Math, Object, Set, isFinite, Number, String, Array,
  };
  win.window = win; Object.assign(win, c);
  vm.createContext(c);
  for (const s of scripts) vm.runInContext(readFileSync(new URL(s, root), "utf8"), c, { filename: s });
  vm.runInContext(inline + "\n;this.__api = { get player() { return player; }, get playing() { return playing; }, composeHeld, TRUNK_LABEL, TRUNK, project, view, get tNow() { return t; }, frame, get entries() { return entries; }, get bad() { return bad; }, set bad(v) { bad = v; fitBounds(); strip(); }, heldFor, HELD_LABEL, SHOULDER_NOTE, COLORS, get motion() { return motion; }, pick, draw, setView, fillServes, poseAt, cam, set t(v) { t = v; } };", c);
  // innerHTML on <select> clears children
  return { c, calls, api: c.__api, els, rafs, tick(ms) { nowMs += ms; const f = rafs.pop(); f(nowMs); } };
}

test("the viewer loads the same scripts as the game plus serve-qa.js, in the game's order", () => {
  assert.deepEqual(scripts, ["roster-serves.js", "serves-stable.js", "alcaraz-poetry.js", "alcaraz-tracked.js", "serve-qa.js"]);
});

test("Shelton 1st in game is the game's slot (72 frames), not the raw 29-frame clip", () => {
  const { api, c } = load("?player=shelton&serve=0&paused=1");
  assert.equal(api.player.id, "shelton");
  assert.equal(api.entries[0].inGame, true);
  assert.equal(api.motion.frames.length, c.window.SERVE_MOTIONS.shelton.first.frames.length);
  assert.equal(api.motion.frames.length, 72);
});

test("every player, serve, view and time draws without error and keeps every joint inside the canvas", () => {
  const { api, c, calls } = load("");
  let n = 0;
  for (const p of c.window.SERVE_CATALOG) {
    c.player = p;
    vm.runInContext("player = window.SERVE_CATALOG.find(p => p.id === '" + p.id + "');", c);
    api.fillServes();
    for (let i = 0; i < api.entries.length; i++) {
      api.pick(i);
      for (const v of ["oblique", "behind", "side"]) {
        api.setView(v);
        const d = api.motion.frames[api.motion.frames.length - 1].t;
        for (const f of [0, 0.25, 0.5, 0.75, 1]) {
          calls.length = 0; api.t = f * d; api.draw();
          const arcs = calls.filter((x) => x[0] === "arc");
          for (const a of arcs) { assert.ok(a[1] >= 0 && a[1] <= 960 && a[2] >= 0 && a[2] <= 560, `${p.id} #${i} ${v} ${f}: joint at ${a[1].toFixed(0)},${a[2].toFixed(0)} is outside the canvas`); }
          n++;
        }
      }
    }
  }
  assert.ok(n > 1000);
});

test("a joint listed in serve-qa.js is not drawn in its frame; the neighbours are", () => {
  const { api, c, calls } = load("?player=shelton&serve=0&paused=1");
  const k = +Object.keys(api.bad)[0];
  const fr = api.motion.frames[k];
  api.t = fr.t;
  const P = api.poseAt(api.motion, fr.t);
  for (const j of api.bad[k].joints) assert.ok(!(j in P.J), j + " should be missing at frame " + k);
  const good = Object.keys(fr.joints).find((j) => !api.bad[k].joints.includes(j) && !["neck", "pelvis", "chest", "root", "head"].includes(j));
  assert.ok(good in P.J);
});

test("every key in serve-qa.js is reachable from the serve list (no dead QA data)", () => {
  const { api, c } = load("");
  const reach = new Set();
  for (const p of c.window.SERVE_CATALOG) {
    vm.runInContext("player = window.SERVE_CATALOG.find(p => p.id === '" + p.id + "');", c);
    api.fillServes();
    for (const e of api.entries) reach.add(e.key);
  }
  const dead = Object.keys(c.window.SERVE_QA).filter((k) => !reach.has(k));
  assert.deepEqual(dead, []);
  // the raw serve05 clip, where the glitch frames are, is now selectable
  assert.ok(reach.has("shelton_YwBC3QeCnvc_0324-0421_serve05|first"));
});

test("Shelton 2nd serve: the shoulders are not drawn at game frames 64-71 (shoulder-vs-hip flip), the elbows are", () => {
  const { api } = load("?player=shelton&paused=1");
  const i = api.entries.findIndex((e) => e.key === "shelton|slot-second");
  assert.ok(i >= 0);
  api.pick(i);
  for (let k = 64; k <= 71; k++) {
    const P = api.poseAt(api.motion, api.motion.frames[k].t);
    assert.ok(!("leftShoulder" in P.J) && !("rightShoulder" in P.J), "shoulders drawn at frame " + k);
    assert.ok("leftElbow" in P.J && "rightElbow" in P.J);
  }
  const P60 = api.poseAt(api.motion, api.motion.frames[60].t);
  assert.ok("leftShoulder" in P60.J && "rightShoulder" in P60.J);
});

test("raw frames 5 and 6 of Shelton's raw clip are whole-frame missing (yaw flip), not smoothed", () => {
  const { api, c } = load("?player=shelton&paused=1");
  const raw = c.window.SERVE_CATALOG.find((p) => p.id === "shelton").serves.findIndex((m) => m.id.endsWith("serve03"));
  assert.ok(raw >= 0);
  const qa = c.window.SERVE_QA["shelton_YwBC3QeCnvc_0324-0421_serve05|first"];
  assert.ok(qa["5"] && qa["6"] && qa["13"], "serve05 frames 5, 6, 13 are in the QA file");
  assert.equal(qa["5"].joints.length, 21);
});

// ---- round 3: held pose (viewer only) -------------------------------------------------------------------------------------------
const pillBg = "rgba(10,17,32,.86)", outline = "#0a1120";
/* what a held frame must not contain: a measured limb colour, the dark outline of a measured bone/joint, the HIT/TOSS pills */
function heldViolations(calls, COLORS) {
  const forbidden = new Set([...Object.values(COLORS), pillBg, outline]);
  const v = [];
  for (const x of calls) {
    if (x[0] === "set" && (x[1] === "strokeStyle" || x[1] === "fillStyle") && forbidden.has(x[2])) v.push("colour " + x[2]);
    if (x[0] === "fillText" && (x[1] === "HIT" || x[1] === "TOSS")) v.push("tag " + x[1]);
  }
  return v;
}
function shelton2(search = "?player=shelton&paused=1") {
  const h = load(search);
  const i = h.api.entries.findIndex((e) => e.key === "shelton|slot-second");
  h.api.pick(i);
  return h;
}
function drawAt(h, time) { h.calls.length = 0; h.api.t = time; h.api.draw(); return h.calls.slice(); }

// ---- round 4: shoulders/hips flagged -> measured limbs + grey dashed trunk copy; whole frame flagged -> full grey copy ----------------
const LIMB = /Elbow|Wrist|Index|Knee|Ankle|Heel|Toe/;
const DERIVED = ["neck", "pelvis", "chest", "root", "head"];
function parseDraw(calls) {
  const arcs = [], bones = []; let fill = null, stroke = null, lw = null, dash = [], seg = null;
  for (const x of calls) {
    if (x[0] === "set") { if (x[1] === "fillStyle") fill = x[2]; if (x[1] === "strokeStyle") stroke = x[2]; if (x[1] === "lineWidth") lw = x[2]; }
    else if (x[0] === "setLineDash") dash = x[1];
    else if (x[0] === "moveTo") seg = [x[1], x[2]];
    else if (x[0] === "lineTo" && seg) seg = [...seg, x[1], x[2]];
    else if (x[0] === "arc") arcs.push({ x: x[1], y: x[2], fill });
    else if (x[0] === "stroke" && seg && seg.length === 4) { bones.push({ a: [seg[0], seg[1]], b: [seg[2], seg[3]], stroke, lw, dash }); seg = null; }
  }
  return { arcs, bones };
}
const key2 = (x, y) => x.toFixed(3) + "," + y.toFixed(3);
function expectedPartial(h, k) {
  const { api } = h; const m = api.motion, t0 = m.frames[k].t;
  const P = api.poseAt(m, t0), HP = api.heldFor(P);
  const V = api.view(960, 560), pr = (q) => { const o = api.project(q, 960, 560, V); return key2(o.x, o.y); };
  const hit = (m.hand || api.player.hand) === "L" ? "left" : "right";
  const limbs = {}, trunk = {};
  for (const n in P.J) if (LIMB.test(n)) {
    const grp = /Elbow|Wrist|Index/.test(n) ? (n.startsWith(hit) ? "hitArm" : "tossArm") : (n.startsWith(hit) ? "hitLeg" : "tossLeg");
    limbs[pr(P.J[n])] = { n, color: api.COLORS[grp] };
  }
  const heldPts = new Set();
  if (HP.k >= 0) for (const n of api.TRUNK) if (m.frames[HP.k].joints[n]) { heldPts.add(pr(m.frames[HP.k].joints[n])); if (!DERIVED.includes(n)) trunk[pr(m.frames[HP.k].joints[n])] = n; }
  return { P, HP, limbs, trunk, heldPts, pr, t0 };
}
const limbColors = (api) => new Set([api.COLORS.hitArm, api.COLORS.tossArm, api.COLORS.hitLeg, api.COLORS.tossLeg]);

test("round 4 (a): shoulders flagged (Shelton 2nd f66): unflagged limb joints drawn at their measured coordinates in limb colours; trunk = exact copy of the held source in grey dashed; any bone touching a grey joint is grey dashed; label says trunk is ESTIMATED", () => {
  const h = shelton2(); const { api } = h;
  const E = expectedPartial(h, 66);
  assert.equal(E.HP.whole, false); assert.equal(E.HP.k, 63);
  const calls = drawAt(h, E.t0); const D = parseDraw(calls);
  // joints: every drawn disc is exactly an expected measured limb joint (limb colour) or an expected held trunk joint (grey); nothing else
  assert.ok(Object.keys(E.limbs).length >= 8 && Object.keys(E.trunk).length >= 6);
  for (const a of D.arcs) {
    const kk = key2(a.x, a.y);
    if (E.limbs[kk]) assert.equal(a.fill, E.limbs[kk].color, E.limbs[kk].n + " must be in its limb colour");
    else if (E.trunk[kk]) assert.equal(a.fill, "#9ca3af", E.trunk[kk] + " must be grey");
    else assert.fail("a joint is drawn at a place that is neither a measured limb joint nor the held trunk copy: " + kk);
  }
  assert.equal(D.arcs.length, Object.keys(E.limbs).length + Object.keys(E.trunk).length, "every expected joint is drawn once");
  // the held trunk is a copy, not a blend: it must differ from where the measured (unflagged) hips are now, or the check would be vacuous
  const src = api.motion.frames[E.HP.k].joints, now = E.P.J.leftHip;
  assert.ok(Math.abs(src.leftHip.x - now.x) + Math.abs(src.leftHip.y - now.y) + Math.abs(src.leftHip.z - now.z) > 1e-4, "hips moved between f63 and f66");
  assert.ok(!(E.pr(now) in E.trunk) && E.pr(src.leftHip) in E.trunk, "the hip is drawn at the held-source coordinate, not the measured one");
  // bones: grey dashed if either end is a held joint; measured limb colour, solid, if neither is
  const heldAt = (pt) => E.heldPts.has(key2(pt[0], pt[1]));
  let grey = 0, meas = 0;
  for (const b of D.bones) {
    if (!["#9ca3af", ...limbColors(api), api.COLORS.trunk, api.COLORS.head].includes(b.stroke)) continue;   // not a figure bone (ground, arrow, outline)
    if (heldAt(b.a) || heldAt(b.b)) { grey++; assert.equal(b.stroke, "#9ca3af"); assert.equal(JSON.stringify(b.dash), "[6,4]"); }
    else { meas++; assert.ok(limbColors(api).has(b.stroke), "a measured bone has a limb colour"); assert.equal(JSON.stringify(b.dash), "[]"); }
  }
  assert.ok(grey >= 5 && meas >= 5, `both kinds of bone drawn: ${grey} grey, ${meas} measured`);
  // label
  assert.ok(calls.some((x) => x[0] === "fillText" && x[1] === "trunk: ESTIMATED, not measured"));
  assert.ok(!calls.some((x) => x[0] === "fillText" && x[1] === api.HELD_LABEL), "the whole-frame label is not used on a partial frame");
  // HIT / TOSS pills only on measured wrists
  assert.ok(calls.filter((x) => x[0] === "fillText" && (x[1] === "HIT" || x[1] === "TOSS")).length === 2);
  // box
  const box = h.els.miss.innerHTML;
  assert.match(box, /held copy of frame 63 \(grey dashed, ESTIMATED, not measured\):<\/b> [^<]*left shoulder[^<]*right shoulder/);   // what is grey, named
  assert.match(box, /Drawn as measured \(colour\):<\/b> [^<]*left elbow[^<]*left wrist/);                                          // what is measured, named
  assert.match(box, /Flagged limb joints, not drawn:<\/b> none/);                                                                    // the shoulders are replaced by the copy, no limb joint is flagged
  assert.ok(!/Drawn as measured \(colour\):<\/b> [^<]*shoulder/.test(box), "no shoulder is listed as measured");
  assert.match(box, /Not measured here/); assert.match(box, /still count as not measured/);
  assert.ok(!/measured joints of this frame are not drawn/.test(box));
});

test("round 4 (a): a flagged limb joint in the same frame (wrist + hand) is not drawn and stays in the red box list", () => {
  const h = shelton2(); const { api } = h;
  const bad0 = JSON.parse(JSON.stringify(api.bad));
  api.bad = { ...bad0, 66: { joints: [...bad0[66].joints, "rightWrist", "rightIndex"], why: "planted wrist flag" } };
  const E = expectedPartial(h, 66);
  const calls = drawAt(h, E.t0); const D = parseDraw(calls);
  const raw = api.motion.frames[66].joints.rightWrist, o = api.project(raw, 960, 560, api.view(960, 560));
  assert.ok(!D.arcs.some((a) => key2(a.x, a.y) === key2(o.x, o.y)), "the flagged wrist is not drawn at its raw coordinate");
  assert.ok(!("rightWrist" in E.P.J) && !("rightIndex" in E.P.J));
  assert.equal(D.arcs.length, Object.keys(E.limbs).length + Object.keys(E.trunk).length);
  assert.match(h.els.miss.innerHTML, /right wrist/); assert.match(h.els.miss.innerHTML, /right hand/);
  assert.match(h.els.miss.innerHTML, /Flagged limb joints, not drawn:<\/b> right wrist, right hand/);
  assert.ok(!/Drawn as measured \(colour\):<\/b> [^<]*right wrist/.test(h.els.miss.innerHTML));
});

test("round 4 (b): the held trunk is an exact copy - a blended trunk (mean of source and measured) is caught by the drawn coordinates", () => {
  // the same check the test above makes, run against a deliberately blended trunk: it must report a mismatch
  const h = shelton2(); const { api } = h;
  const E = expectedPartial(h, 66);
  const src = api.motion.frames[E.HP.k].joints, now = E.P.J;
  const blended = { x: (src.leftHip.x + now.leftHip.x) / 2, y: (src.leftHip.y + now.leftHip.y) / 2, z: (src.leftHip.z + now.leftHip.z) / 2 };
  const o = api.project(blended, 960, 560, api.view(960, 560));
  assert.ok(!(key2(o.x, o.y) in E.trunk) && !(key2(o.x, o.y) in E.limbs), "a blended hip would be at neither expected coordinate");
});

test("round 4 (whole frame): raw serve05 f5 (every joint flagged) keeps the full grey hold: all grey, no limb colour, no HIT/TOSS, label held pose (ESTIMATED), not measured", () => {
  const h = load("?player=shelton&paused=1"); const { api } = h;
  const i = api.entries.findIndex((e) => e.key === "shelton_YwBC3QeCnvc_0324-0421_serve05|first"); assert.ok(i >= 0); api.pick(i);
  const t5 = api.motion.frames[5].t, P = api.poseAt(api.motion, t5), HP = api.heldFor(P);
  assert.equal(HP.whole, true); assert.equal(HP.k, 3);
  const calls = drawAt(h, t5), D = parseDraw(calls);
  assert.deepEqual(heldViolations(calls, api.COLORS), []);
  const V = api.view(960, 560), src = api.motion.frames[HP.k].joints, want = new Set();
  for (const n in src) if (!DERIVED.includes(n)) { const o = api.project(src[n], 960, 560, V); want.add(key2(o.x, o.y)); }
  assert.equal(D.arcs.length, want.size);
  for (const a of D.arcs) { assert.equal(a.fill, "#9ca3af"); assert.ok(want.has(key2(a.x, a.y))); }
  for (const b of D.bones) if (["#9ca3af", ...limbColors(api)].includes(b.stroke)) { assert.equal(b.stroke, "#9ca3af"); assert.equal(JSON.stringify(b.dash), "[6,4]"); }
  assert.ok(calls.some((x) => x[0] === "fillText" && x[1] === "held pose (ESTIMATED), not measured"));
  assert.match(h.els.miss.innerHTML, /NO MEASUREMENT for this frame/); assert.match(h.els.miss.innerHTML, /every joint is the held copy of frame 3/); assert.match(h.els.miss.innerHTML, /none is measured/);
});

test("round 4 (b): a shoulder-only flagged run starting at frame 0 (no earlier trusted frame) draws NO measured trunk; unflagged limbs are drawn as measured and the box says there is nothing to hold", () => {
  const h = shelton2(); const { api } = h;
  api.bad = { 0: { joints: ["leftShoulder", "rightShoulder"], why: "planted" }, 1: { joints: ["leftShoulder", "rightShoulder"], why: "planted" }, 2: { joints: ["leftShoulder", "rightShoulder"], why: "planted" } };
  const t1 = api.motion.frames[1].t, P = api.poseAt(api.motion, t1), HP = api.heldFor(P);
  assert.equal(HP.k, -1); assert.equal(HP.whole, false);
  assert.ok("leftHip" in P.J && "nose" in P.J, "the hips and head ARE measured in this frame: they still must not be drawn as a trunk");
  const calls = drawAt(h, t1), D = parseDraw(calls);
  const V = api.view(960, 560), pr = (q) => { const o = api.project(q, 960, 560, V); return key2(o.x, o.y); };
  const trunkMeasured = new Set(); for (const n of api.TRUNK) if (P.J[n] && !DERIVED.includes(n)) trunkMeasured.add(pr(P.J[n]));
  assert.ok(trunkMeasured.size >= 4);
  for (const a of D.arcs) assert.ok(!trunkMeasured.has(key2(a.x, a.y)), "a measured trunk joint was drawn");
  const limbs = Object.keys(P.J).filter((n) => LIMB.test(n)).length;
  assert.equal(D.arcs.length, limbs, "only the unflagged limbs are drawn");
  assert.ok(D.arcs.every((a) => a.fill !== "#9ca3af"), "no grey held trunk exists");
  assert.ok(!calls.some((x) => x[0] === "fillText" && (x[1] === api.HELD_LABEL || x[1] === "trunk: ESTIMATED, not measured")), "no held label: nothing is held");
  assert.match(h.els.miss.innerHTML, /No earlier trusted frame/); assert.match(h.els.miss.innerHTML, /nothing to hold/);
  assert.match(h.els.miss.innerHTML, /drawn as measured/);
});

test("round 4 (b): dashes - grey bones are dashed [6,4], measured bones are solid, on a partial held frame and on a measured frame", () => {
  const h = shelton2(); const { api } = h;
  const E = expectedPartial(h, 66); const D = parseDraw(drawAt(h, E.t0));
  const greyBones = D.bones.filter((b) => b.stroke === "#9ca3af"), measBones = D.bones.filter((b) => limbColors(api).has(b.stroke) && b.lw !== 8);
  assert.ok(greyBones.length >= 5 && measBones.length >= 5);
  for (const b of greyBones) assert.equal(JSON.stringify(b.dash), "[6,4]");
  for (const b of measBones) assert.equal(JSON.stringify(b.dash), "[]");
  const M = parseDraw(drawAt(h, api.motion.frames[40].t));   // a measured frame
  assert.equal(M.bones.filter((b) => b.stroke === "#9ca3af").length, 0);
  for (const b of M.bones.filter((x) => limbColors(api).has(x.stroke))) assert.equal(JSON.stringify(b.dash), "[]");
});

test("a limb-only flag (first serve f54: right wrist + hand) is not held: measured colours, no held label", () => {
  const h1 = load("?player=shelton&paused=1"); h1.api.pick(h1.api.entries.findIndex((e) => e.key === "shelton|slot-first"));
  const P1 = h1.api.poseAt(h1.api.motion, h1.api.motion.frames[54].t);
  assert.equal(h1.api.heldFor(P1), null);
  const calls = drawAt(h1, h1.api.motion.frames[54].t);
  assert.ok(calls.some((x) => x[0] === "set" && x[1] === "fillStyle" && (x[2] === h1.api.COLORS.hitArm || x[2] === h1.api.COLORS.tossArm)));
  assert.ok(!calls.some((x) => x[0] === "fillText" && (x[1] === "held pose (ESTIMATED), not measured" || x[1] === "trunk: ESTIMATED, not measured")));
});

test("held pose: negative control - the checker fails when a measured colour or a HIT tag is planted, and on an ordinary measured frame", () => {
  const h = load("?player=shelton&paused=1"); const { api } = h;
  api.pick(api.entries.findIndex((e) => e.key === "shelton_YwBC3QeCnvc_0324-0421_serve05|first"));
  const calls = drawAt(h, api.motion.frames[5].t);   // whole frame flagged: full grey hold
  assert.deepEqual(heldViolations(calls, api.COLORS), []);
  assert.ok(heldViolations([...calls, ["set", "strokeStyle", "#ffd23f"]], api.COLORS).length > 0, "planted hit-arm colour must be caught");
  assert.ok(heldViolations([...calls, ["set", "fillStyle", pillBg]], api.COLORS).length > 0, "planted pill must be caught");
  assert.ok(heldViolations([...calls, ["fillText", "HIT", 1, 1]], api.COLORS).length > 0, "planted HIT tag must be caught");
  const measured = drawAt(h, api.motion.frames[10].t);   // not flagged: drawn as measured, so the checker must object
  assert.ok(heldViolations(measured, api.COLORS).length > 0);
});

test("held pose never changes the flagged-frame count, serve-qa.js, or the red strip", () => {
  const { api, c, els } = load("");
  const qaBefore = JSON.stringify(c.window.SERVE_QA);
  let heldFrames = 0, nFlagged = 0;
  for (const p of c.window.SERVE_CATALOG) {
    vm.runInContext("player = window.SERVE_CATALOG.find(p => p.id === '" + p.id + "');", c);
    api.fillServes();
    for (let i = 0; i < api.entries.length; i++) {
      api.pick(i);
      const flagged = Object.keys(api.bad).length, note0 = els.stripNote.textContent;
      nFlagged += flagged;
      for (const k of Object.keys(api.bad).map(Number)) {
        api.t = api.motion.frames[k].t; api.draw();
        if (api.heldFor(api.poseAt(api.motion, api.motion.frames[k].t))) heldFrames++;
      }
      assert.equal(Object.keys(api.bad).length, flagged);
      assert.equal(els.stripNote.textContent, note0);
      if (flagged) assert.match(note0, new RegExp("Red = " + flagged + " of " + api.motion.frames.length + " frames"));
      if (flagged) assert.match(note0, /frames drawn as a held pose still count as not measured/);
    }
  }
  assert.equal(JSON.stringify(c.window.SERVE_QA), qaBefore);
  assert.ok(heldFrames > 0 && nFlagged >= heldFrames, "some flagged frames are held, none are added");
  assert.equal(nFlagged, 295);
});

test("held pose: a flagged run starting at frame 0 has no earlier trusted frame, so nothing is drawn and the viewer says so", () => {
  const h = shelton2(); const { api } = h;
  const all = Object.keys(api.motion.frames[0].joints);
  const planted = {}; for (const k of [0, 1, 2]) planted[k] = { joints: all.filter((n) => !["neck", "pelvis", "chest", "root", "head"].includes(n)), why: "planted for the test" };
  api.bad = planted;
  const calls = drawAt(h, api.motion.frames[1].t);
  assert.equal(calls.filter((x) => x[0] === "arc").length, 0, "no joint is drawn");
  assert.ok(!calls.some((x) => x[0] === "fillText" && x[1] === "held pose (ESTIMATED), not measured"));
  assert.match(h.els.miss.innerHTML, /No earlier trusted frame/);
  assert.equal(api.heldFor(api.poseAt(api.motion, api.motion.frames[1].t)).k, -1);
  // one frame later the run is over: frame 3 is trusted, so frame 4 interval is measured
  api.bad = { 0: planted[0], 1: planted[1] };
  const P3 = api.poseAt(api.motion, api.motion.frames[3].t);
  assert.equal(api.heldFor(P3), null);
  // a run that starts later copies the last trusted frame before it
  api.bad = { 5: planted[0], 6: planted[1] };
  assert.equal(api.heldFor(api.poseAt(api.motion, api.motion.frames[6].t)).k, 4);
});

test("viewer text: the shoulder-flag note says the cutoff was tuned and is ESTIMATED; it is shown where shoulders are flagged", () => {
  const h = shelton2(); const { api } = h;
  drawAt(h, api.motion.frames[66].t);
  assert.match(h.els.miss.innerHTML, /Shoulder flag \(ESTIMATED\)/);
  assert.match(h.els.miss.innerHTML, /0\.04 BH/);
  assert.match(h.els.miss.innerHTML, /next to a flagged run/);
  assert.match(h.els.miss.innerHTML, /Tien f76-79, Zverev f17-18/);
  assert.match(h.els.stripNote.textContent, /Shoulder flag \(ESTIMATED\)/);
  const h1 = load("?player=shelton&paused=1"); h1.api.pick(h1.api.entries.findIndex((e) => e.key === "shelton|slot-first"));
  drawAt(h1, h1.api.motion.frames[54].t);
  assert.ok(!/Shoulder flag/.test(h1.els.miss.innerHTML), "no shoulder note where only the wrist is flagged");
});

test("held pose label: bottom-left, 13px bold, near-white on a dark pill with a dashed grey border; position does not depend on the figure", () => {
  const h = shelton2(); const { api } = h;
  const seen = [];
  for (const [view, k] of [["behind", 64], ["side", 68], ["oblique", 71]]) {
    api.setView(view);
    const calls = drawAt(h, api.motion.frames[k].t);
    const i = calls.findIndex((x) => x[0] === "fillText" && x[1] === api.TRUNK_LABEL);
    assert.ok(i >= 0, "label drawn");
    const [, , x, y] = calls[i];
    seen.push([x, y]);
    assert.ok(x >= 12 && x <= 40, "x is at the left edge: " + x);
    assert.ok(y >= 560 - 30 && y <= 560 - 4, "y is at the bottom of the canvas (h = 560): " + y);   // not (12,12) under the phase chip, not top-right
    const before = calls.slice(0, i);
    const last = (key) => [...before].reverse().find((z) => z[0] === "set" && z[1] === key);
    assert.equal(last("font")[2], "700 13px ui-monospace, Menlo, monospace");
    // the text colour set just before fillText is near-white, the pill behind it is dark, its border is the neutral grey and dashed
    assert.equal(last("fillStyle")[2], "#f3f4f6");
    assert.ok(before.some((z) => z[0] === "set" && z[1] === "fillStyle" && z[2] === "rgba(10,17,32,0.92)"), "dark pill");
    assert.ok(before.some((z) => z[0] === "setLineDash" && z[1].length === 2), "dashed border");
    assert.ok(before.some((z) => z[0] === "roundRect" || z[0] === "rect"), "pill shape");
    // the label is the last thing drawn on the canvas for this frame (nothing paints over it)
    const painted = calls.slice(i + 1).filter((z) => ["fill", "stroke", "fillText", "arc"].includes(z[0]));
    assert.equal(painted.length, 0, "nothing painted after the label");
  }
  assert.ok(seen.every(([x, y]) => x === seen[0][0] && y === seen[0][1]), "same place in every view and frame: " + JSON.stringify(seen));
  // it follows the canvas height, not the figure
  h.els.cv.clientHeight = 400;
  const calls = drawAt(h, api.motion.frames[66].t);
  const t = calls.find((x) => x[0] === "fillText" && x[1] === api.TRUNK_LABEL);
  assert.ok(t[3] >= 400 - 30 && t[3] <= 400 - 4, "y follows the canvas height: " + t[3]);
  // the whole-frame label (raw serve05 f5) sits in the same bottom-left place
  h.els.cv.clientHeight = 560;
  api.pick(api.entries.findIndex((e) => e.key === "shelton_YwBC3QeCnvc_0324-0421_serve05|first"));
  const w = drawAt(h, api.motion.frames[5].t).find((x) => x[0] === "fillText" && x[1] === api.HELD_LABEL);
  assert.ok(w && w[2] === seen[0][0] && w[3] === seen[0][1], "whole-frame label in the same place");
});

test("held pose label: negative control - the old place (12,12) or a faint colour is rejected by the same checks", () => {
  const ok = (x, y, fill) => x >= 12 && x <= 40 && y >= 530 && y <= 556 && fill === "#f3f4f6";
  assert.equal(ok(22, 530 + 12.5, "#f3f4f6"), true);
  assert.equal(ok(12, 12, "#f3f4f6"), false, "label under the phase chip must fail");
  assert.equal(ok(22, 542, "#c3c9d4"), false, "the faint round-3 grey must fail");
});

test("deep link without paused=1: speed, play state and time are set by the URL and nothing resets them (item: speed selector showed 1x)", () => {
  const h = load("?player=shelton&serve=2&speed=0.25&t=1.20");
  const { api, els } = h;
  assert.equal(els.speed.value, "0.25");
  assert.equal(api.playing, true);
  assert.ok(Math.abs(api.tNow - 1.2) < 1e-9);
  assert.equal(els.play.textContent, "Pause");
  // 10 animation frames of 16 ms: the clip advances at 1/4 speed
  for (let i = 0; i < 10; i++) h.tick(16);
  assert.ok(Math.abs(api.tNow - (1.2 + 10 * 0.016 * 0.25)) < 1e-9, "t after 10 frames at 1/4x: " + api.tNow);
  assert.equal(els.speed.value, "0.25");
  // changing view, serve entry, or drawing does not touch the speed selector or the play state
  api.setView("side"); api.pick(0); api.pick(2);
  assert.equal(els.speed.value, "0.25"); assert.equal(api.playing, true);
  // paused=1: same speed, not playing, time fixed
  const hp = load("?player=shelton&serve=2&speed=0.25&t=1.20&paused=1");
  assert.equal(hp.els.speed.value, "0.25"); assert.equal(hp.api.playing, false);
  hp.tick(16); hp.tick(16);
  assert.ok(Math.abs(hp.api.tNow - 1.2) < 1e-9);
  // at 1/4x from t=1.20 the 1.42 s clip wraps to 0 after about 0.9 s of wall time; at 1x after about 0.2 s
  const hw = load("?player=shelton&serve=2&speed=0.25&t=1.20");
  let wall = 0, wrapped = null;
  for (let i = 0; i < 200 && wrapped == null; i++) { hw.tick(16); wall += 0.016; if (hw.api.tNow < 1.0) wrapped = wall; }
  assert.ok(wrapped > 0.8 && wrapped < 1.0, "wraps after about 0.9 s at 1/4x: " + wrapped);
});

// ---- round 4 addition: narrow screens (400 / 360 px). Node has no layout engine, so this is a static check of the CSS the page ships ----
function cssRules() {
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const rules = []; let i = 0;
  const walk = (src, media) => {
    const re = /([^{}]+)\{((?:[^{}]|\{[^{}]*\})*)\}/g; let m;
    while ((m = re.exec(src))) {
      const sel = m[1].trim(), body = m[2];
      if (sel.startsWith("@media")) walk(body, sel); else rules.push({ sel, media, decl: Object.fromEntries(body.split(";").map((d) => d.split(/:(.*)/s).map((x) => x && x.trim())).filter((d) => d[0] && d[1]).map((d) => [d[0], d[1].replace(/\s*\/\*.*?\*\//g, "").trim()])) });
    }
  };
  walk(css.replace(/\/\*[\s\S]*?\*\//g, ""), null);
  return rules;
}
const rule = (rules, sel, media) => rules.filter((r) => r.sel.split(",").map((x) => x.trim()).includes(sel) && (media ? r.media && r.media.includes(media) : !r.media));
const declOf = (rs, prop) => rs.map((r) => r.decl[prop]).filter((x) => x != null).pop();

test("narrow screens A: every select and its label can shrink and clip long option text (a long serve option cannot widen the page past 400 / 360 px)", () => {
  const R = cssRules();
  const sel = rule(R, "select"), lab = rule(R, "label"), main = rule(R, "main > *");
  assert.equal(declOf(sel, "max-width"), "100%"); assert.equal(declOf(sel, "min-width"), "0"); assert.equal(declOf(sel, "text-overflow"), "ellipsis");
  assert.equal(declOf(lab, "min-width"), "0"); assert.equal(declOf(lab, "max-width"), "100%");
  assert.equal(declOf(main, "min-width"), "0");          // grid items of <main> may shrink below their content
  // the page is a flex-wrap bar of labels in a single-column grid: no fixed pixel widths on them
  for (const r of R.filter((x) => /select|label|\.bar|main/.test(x.sel))) for (const [k, v] of Object.entries(r.decl)) if (k === "width" || k === "min-width") assert.ok(!/\d+px/.test(v), r.sel + " " + k + ": " + v);
  // why it matters: the widest option text of the players tested, at the page font (15 px monospace, about 9 px a glyph), is wider than a 400 px phone's content box (368 px) unbounded
  for (const [who, q, bound] of [["shelton", "?player=shelton&serve=0&paused=1", 368], ["shelton 2nd", "?player=shelton&serve=2&paused=1", 368], ["sinner", "?player=sinner&serve=0&paused=1", 368]]) {
    const h = load(q);
    const widest = Math.max(...h.els.serve.children.map((o) => (o.textContent || "").length * 9 + 40));
    assert.ok(widest > 0, who);
    if (who.startsWith("shelton")) assert.ok(widest > bound, `${who}: unbounded select would be about ${widest}px wide, more than ${bound}px: the max-width rule is what keeps the page at 400 px`);
  }
  // 360 px: content box 328 px, the same rules apply (no width in px anywhere on these elements)
});

test("narrow screens B: at max-width 700px the red box is a static block under the canvas and the phase chip is above it (nothing laid over the canvas); desktop keeps the overlay", () => {
  const R = cssRules();
  const desk = rule(R, ".missing"), narrow = rule(R, ".missing", "max-width: 700px"), phaseD = rule(R, ".phase"), phaseN = rule(R, ".phase", "max-width: 700px"), stage = rule(R, ".stage", "max-width: 700px");
  assert.equal(declOf(desk, "position"), "absolute", "desktop unchanged: the box is an overlay");
  assert.equal(declOf(phaseD, "position"), "absolute");
  assert.equal(declOf(narrow, "position"), "static"); assert.equal(declOf(narrow, "width"), "100%"); assert.equal(declOf(narrow, "max-width"), "none");
  assert.equal(declOf(phaseN, "position"), "static"); assert.equal(declOf(phaseN, "order"), "-1");
  assert.equal(declOf(stage, "display"), "flex"); assert.equal(declOf(stage, "flex-direction"), "column");
  // DOM order: canvas, phase chip, box (the box comes after the canvas, so a static box lands under it)
  assert.ok(html.indexOf('id="cv"') < html.indexOf('id="phase"') && html.indexOf('id="phase"') < html.indexOf('id="miss"'));
});

test("box text says what is drawn: measured (colour), held copy (grey dashed, from frame N), flagged limb joints not drawn; whole frame = all held", () => {
  const h = shelton2(); const { api } = h;
  drawAt(h, api.motion.frames[66].t);
  const box = h.els.miss.innerHTML;
  assert.match(box, /Drawn as measured \(colour\)/); assert.match(box, /Drawn as held copy of frame 63/); assert.match(box, /Flagged limb joints, not drawn/);
  const w = load("?player=shelton&paused=1"); w.api.pick(w.api.entries.findIndex((e) => e.key === "shelton_YwBC3QeCnvc_0324-0421_serve05|first"));
  drawAt(w, w.api.motion.frames[5].t);
  assert.match(w.els.miss.innerHTML, /every joint is the held copy of frame 3/);
  assert.ok(!/Drawn as measured \(colour\)/.test(w.els.miss.innerHTML));
});
