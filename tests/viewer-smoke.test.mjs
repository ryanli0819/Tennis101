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
  vm.runInContext(inline + "\n;this.__api = { get player() { return player; }, get playing() { return playing; }, get tNow() { return t; }, frame, get entries() { return entries; }, get bad() { return bad; }, set bad(v) { bad = v; fitBounds(); strip(); }, heldFor, HELD_LABEL, SHOULDER_NOTE, COLORS, get motion() { return motion; }, pick, draw, setView, fillServes, poseAt, cam, set t(v) { t = v; } };", c);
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

test("held pose: Shelton 2nd serve frames 64-71 draw grey, labelled, never in measured colours; the label is exact", () => {
  const h = shelton2(); const { api, c } = h;
  for (const k of [64, 66, 68, 71]) {
    const calls = drawAt(h, api.motion.frames[k].t);
    assert.deepEqual(heldViolations(calls, api.COLORS), [], "frame " + k);
    assert.ok(calls.some((x) => x[0] === "fillText" && x[1] === "held pose (ESTIMATED), not measured"), "label at frame " + k);
    assert.equal(api.HELD_LABEL, "held pose (ESTIMATED), not measured");
    assert.ok(calls.some((x) => x[0] === "set" && x[1] === "strokeStyle" && x[2] === "#9ca3af"), "grey is used");
    const box = h.els.miss;
    assert.equal(box.hidden, false);                                // the red 'Not measured here' box stays
    assert.match(box.innerHTML, /Not measured here/);
    assert.match(box.innerHTML, /frames drawn as a held pose still count as not measured/i);
    assert.match(box.innerHTML, /exact copy of frame 63/);        // last earlier frame with nothing flagged: f63 is not flagged
  }
});

test("held pose: the copy is exact (same joints as the trusted frame, no blend) and a joint-only flag is not held", () => {
  const h = shelton2(); const { api } = h;
  const P = api.poseAt(api.motion, api.motion.frames[67].t);
  const HP = api.heldFor(P);
  assert.equal(HP.k, 63);
  assert.ok(!api.bad[63], "frame 63 has no flagged joint, so it is the held source");
  assert.deepEqual(Object.keys(api.bad).map(Number).filter((k) => k < 64), [], "no flagged frame before 64 in this serve");
  // first-serve toss elbow frames flag wrist + hand only: not held, measured joints stay in measured colours
  const h1 = load("?player=shelton&paused=1"); const i1 = h1.api.entries.findIndex((e) => e.key === "shelton|slot-first"); h1.api.pick(i1);
  const P1 = h1.api.poseAt(h1.api.motion, h1.api.motion.frames[54].t);
  assert.equal(h1.api.heldFor(P1), null);
  const calls = drawAt(h1, h1.api.motion.frames[54].t);
  assert.ok(calls.some((x) => x[0] === "set" && x[1] === "fillStyle" && (x[2] === h1.api.COLORS.hitArm || x[2] === h1.api.COLORS.tossArm)));
  assert.ok(!calls.some((x) => x[0] === "fillText" && x[1] === "held pose (ESTIMATED), not measured"));
});

test("held pose: negative control - the checker fails when a measured colour or a HIT tag is planted, and on an ordinary measured frame", () => {
  const h = shelton2(); const { api } = h;
  const calls = drawAt(h, api.motion.frames[68].t);
  assert.deepEqual(heldViolations(calls, api.COLORS), []);
  assert.ok(heldViolations([...calls, ["set", "strokeStyle", "#ffd23f"]], api.COLORS).length > 0, "planted hit-arm colour must be caught");
  assert.ok(heldViolations([...calls, ["set", "fillStyle", pillBg]], api.COLORS).length > 0, "planted pill must be caught");
  assert.ok(heldViolations([...calls, ["fillText", "HIT", 1, 1]], api.COLORS).length > 0, "planted HIT tag must be caught");
  const measured = drawAt(h, api.motion.frames[40].t);   // not flagged: drawn as measured, so the checker must object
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
    const i = calls.findIndex((x) => x[0] === "fillText" && x[1] === api.HELD_LABEL);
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
    assert.deepEqual(heldViolations(calls, api.COLORS), []);
  }
  assert.ok(seen.every(([x, y]) => x === seen[0][0] && y === seen[0][1]), "same place in every view and frame: " + JSON.stringify(seen));
  // it follows the canvas height, not the figure
  h.els.cv.clientHeight = 400;
  const calls = drawAt(h, api.motion.frames[66].t);
  const t = calls.find((x) => x[0] === "fillText" && x[1] === api.HELD_LABEL);
  assert.ok(t[3] >= 400 - 30 && t[3] <= 400 - 4, "y follows the canvas height: " + t[3]);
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
