// The Sinner walk sheet is built once. draw() is only drawImage: no objects, arrays or constructors.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("../src/animation/walk-gait.js");
const SW = require("../src/walkon/sprite-walk.js");

function ctx() {
  return {
    imageSmoothingEnabled: false,
    globalCompositeOperation: "source-over",
    globalAlpha: 1,
    drawImage() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, fillRect() {},
  };
}
function canvas() { return { width: 0, height: 0, getContext: () => ctx() }; }

const rig = JSON.parse(readFileSync(new URL("../assets/sprites/sinner/rig.json", import.meta.url), "utf8"));
const manifest = JSON.parse(readFileSync(new URL("../assets/sprites/manifest.json", import.meta.url), "utf8"));

test("manifest lists Sinner only, and it matches the copy the page gates on", () => {
  assert.deepEqual(Object.keys(manifest), ["sinner"]);
  assert.equal(manifest.sinner.stride, "assets/sprites/sinner/stride.png");
  assert.equal(manifest.sinner.portrait, "assets/sprites/sinner/portrait.png");
  assert.equal(manifest.sinner.wave, "assets/sprites/sinner/wave.png");
  assert.deepEqual(SW.manifest(), manifest);
  assert.equal(SW.has("sinner"), true);
  assert.equal(SW.has("nadal"), false);
  assert.equal(rig.parts.body.px > 0, true);
  assert.equal(rig.parts.armUR.px > rig.parts.armUL.px, true);
});

test("the walk sheet is built once, and draw allocates nothing", () => {
  SW._clear();
  const made = [];
  const doc = { createElement() { const c = canvas(); made.push(c); return c; } };
  const wave = { width: 20, height: 40 };
  const a = SW.store("sinner", doc, { width: rig.w, height: rig.h }, wave, { width: 8, height: 8 }, rig);
  const built = made.length;
  assert.ok(built > 0);
  assert.equal(a.n, rig.frames);
  const b = SW.store("sinner", doc, { width: rig.w, height: rig.h }, wave, { width: 8, height: 8 }, rig);
  assert.equal(a, b);
  assert.equal(made.length, built);
  assert.equal(SW.sheet("sinner"), a);
  assert.doesNotMatch(SW.draw.toString(), /\{ *\w+:|\[|=>|\bnew\b|\.\.\./);
  let images = 0;
  const dctx = { globalAlpha: 1, drawImage() { images += 1; } };
  for (let i = 0; i < 200; i++) SW.draw(dctx, "sinner", i / 200, 10, 80, 100, i % 2 ? 0.4 : 0);
  assert.equal(images, 300);          // 200 walk frames, plus the wave on the odd calls
  assert.equal(made.length, built);   // draw did not ask for a canvas
  assert.equal(dctx.globalAlpha, 1);
});
