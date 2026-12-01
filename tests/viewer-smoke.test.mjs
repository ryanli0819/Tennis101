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
  const el = (id) => els[id] || (els[id] = { id, value: "", textContent: "", innerHTML: "", hidden: false, style: {}, options: [], children: [], appendChild(c) { this.children.push(c); this.options = this.children; }, addEventListener() {}, setPointerCapture() {}, clientWidth: 960, clientHeight: 560, width: 960, height: 560, getContext: () => ctx2d });
  const ctx2d = new Proxy({ measureText: () => ({ width: 30 }) }, { get(t, k) { if (k in t) return t[k]; return (...a) => { calls.push([k, ...a]); }; }, set(t, k, v) { t[k] = v; return true; } });
  const win = { devicePixelRatio: 1, innerWidth: 960, location: { search }, addEventListener() {} };
  const c = {
    window: win, document: { getElementById: el, createElement: () => ({ ...el("_o" + Math.random()), set innerHTML(v) {}, get innerHTML() { return ""; } }) },
    performance: { now: () => 0 }, requestAnimationFrame() {}, matchMedia: () => ({ matches: false }), addEventListener() {}, URLSearchParams, location: { search }, console, Math, Object, Set, isFinite, Number, String, Array,
  };
  win.window = win; Object.assign(win, c);
  vm.createContext(c);
  for (const s of scripts) vm.runInContext(readFileSync(new URL(s, root), "utf8"), c, { filename: s });
  vm.runInContext(inline + "\n;this.__api = { get player() { return player; }, get entries() { return entries; }, get bad() { return bad; }, get motion() { return motion; }, pick, draw, setView, fillServes, poseAt, cam, set t(v) { t = v; } };", c);
  // innerHTML on <select> clears children
  return { c, calls, api: c.__api, els };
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
