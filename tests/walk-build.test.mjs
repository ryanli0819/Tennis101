// Walk-on body widths come from height and weight. Sinner's waist is narrower than a heavier
// man's at the same height. Portraits and tone tables are built once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const WB = require("../src/walkon/walk-build.js");
const WF = require("../src/walkon/walk-figure.js");

test("waist width follows the body: Sinner is narrower than a heavier man of the same height", () => {
  const h = 1.91, sinner = WB.measures(h, 77), heavy = WB.measures(h, 98);
  assert.ok(sinner.waist < heavy.waist, sinner.waist + " vs " + heavy.waist);
  assert.ok(sinner.thigh < heavy.thigh);
  assert.ok(sinner.shoulder > sinner.waist, "shoulders stay wider than the waist");
  assert.ok(heavy.shoulder > heavy.waist);
  // same inputs return the cached object (no second build)
  assert.equal(WB.measures(h, 77), sinner);
  const n = WB.cacheSize();
  WB.measures(h, 77);
  assert.equal(WB.cacheSize(), n);
  // biacromial is bone: it does not grow when the weight does
  assert.equal(sinner.biacromial, heavy.biacromial);
  // a 3x crop has to show Nadal and Shelton broader than Sinner. Compare width / height,
  // because each sprite is scaled to its own stature. GAME-DESIGN factor, roster kg and m.
  const pros = [
    ["sinner", 1.91, 77],
    ["nadal", 1.85, 85],
    ["shelton", 1.93, 88],
  ];
  const bodyPx = 320; // 40% of an 800 px frame
  const row = {};
  for (const [id, hm, kg] of pros) {
    const m = WB.measures(hm, kg);
    row[id] = {
      bmi: m.bmi,
      waistPx: m.waist / hm * bodyPx,
      shoulderPx: m.shoulder / hm * bodyPx,
      thighOverH: m.thigh / hm,
      shoulderOverH: m.shoulder / hm,
    };
  }
  assert.ok(row.nadal.shoulderOverH > row.sinner.shoulderOverH * 1.12, JSON.stringify(row));
  assert.ok(row.shelton.shoulderOverH > row.sinner.shoulderOverH * 1.08, JSON.stringify(row));
  assert.ok(row.nadal.thighOverH > row.sinner.thighOverH * 1.15, JSON.stringify(row));
  assert.ok(row.shelton.thighOverH > row.sinner.thighOverH * 1.10, JSON.stringify(row));
  console.log("WALK-BUILD", JSON.stringify(row));
});

test("three tones per colour, cached; limb and torso add no fields and return nothing", () => {
  const t = WB.tones("#1f2f4a");
  assert.equal(t.length, 3);
  assert.equal(WB.tones("#1f2f4a"), t);
  assert.notEqual(t[0], t[1]);
  assert.notEqual(t[1], t[2]);
  const ctx = new Proxy({}, { get: () => () => {} });
  const before = Object.keys(WF.scratch).length;
  for (let i = 0; i < 200; i++) {
    assert.equal(WF.limb(ctx, 0, 0, 10, 30, 4, 3, t), undefined);
    assert.equal(WF.joint(ctx, 10, 30, 3, t), undefined);
    WF.scratch.tx = 20; WF.scratch.shY = 0; WF.scratch.hipY = 40; WF.scratch.h = 80;
    WF.scratch.sh = 18; WF.scratch.wa = 12; WF.scratch.hp = 14; WF.scratch.near = 0;
    WF.scratch.shirt = t; WF.scratch.shorts = t; WF.scratch.skin = t;
    assert.equal(WF.torso(ctx, WF.scratch), undefined);
  }
  assert.equal(Object.keys(WF.scratch).length, before);
  assert.equal(WB.toneSize(), 1);
});

test("portrait card is built once per pro and kit", () => {
  const made = [];
  global.document = {
    createElement() {
      const c = {
        width: 0, height: 0,
        getContext: () => new Proxy({}, {
          get: (_t, prop) => (prop === "createRadialGradient" || prop === "createLinearGradient")
            ? () => ({ addColorStop() {} })
            : () => {},
        }),
      };
      made.push(c);
      return c;
    },
  };
  const P = { id: "sinner", first: "Jannik", last: "SINNER", skin: "#f2cfae", hair: "#c4672f", shirt: "#1f2f4a", cap: "#f2f2ef", look: { style: "cap-curls" } };
  const a = WF.card(P), b = WF.card(P);
  assert.equal(a, b);
  assert.equal(made.length, 1);
  WF.card(P);
  assert.equal(WF.cardCount(), 1);
  const Q = Object.assign({}, P, { id: "shelton", shirt: "#c9ccd0" });
  const c = WF.card(Q);
  assert.notEqual(c, a);
  assert.equal(made.length, 2);
  assert.equal(WF.card(Q), c);
  delete global.document;
});

test("look gaps: every current pro has skin, hair colour and a hair style; a blank pro is listed", () => {
  const win = { ROSTER: [] };
  win.window = win;
  runInNewContext(readFileSync(new URL("../src/players/looks.js", import.meta.url), "utf8"), win);
  const rosterLook = {
    sinner: { hair: "#c4672f", look: { style: "cap-curls" } },
    alcaraz: { hair: "#2a1c14", look: { style: "long-band", beard: true, band: "#f6f6f2" } },
  };
  const missing = [];
  for (const id of Object.keys(win.LOOKS)) {
    const L = win.LOOKS[id];
    const p = { id, skin: L.skin, hair: L.hair && L.hair[0], hairTone: L.hair, look: Object.assign({}, L.look, (rosterLook[id] && rosterLook[id].look) || {}) };
    if (rosterLook[id] && rosterLook[id].hair) p.hair = rosterLook[id].hair;
    const g = WB.lookGaps(p);
    if (g.length) missing.push(id + ":" + g.join(","));
  }
  assert.deepEqual(missing, []);
  assert.deepEqual(WB.lookGaps({}), ["skin", "hair", "hairStyle"]);
  assert.equal(WB.NEUTRAL.hairStyle, "short");
});
