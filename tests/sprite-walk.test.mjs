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
    drawImage() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, fillRect() {}, clearRect() {},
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
  assert.equal(a.parts.footL.height, rig.parts.footL.h);
  const b = SW.store("sinner", doc, { width: rig.w, height: rig.h }, wave, { width: 8, height: 8 }, rig);
  assert.equal(a, b);
  assert.equal(made.length, built);
  assert.equal(SW.sheet("sinner"), a);
  assert.doesNotMatch(SW.draw.toString(), /\{ *\w+:|=>|\bnew\b|\.\.\.|\[\s*\]/);
  const s1 = SW.anchor({ frac: 0.2, lx: 1, ly: 2, rx: 3, ry: 4 });
  const s2 = SW.anchor({ frac: 0.2, lx: 5, ly: 6, rx: 9, ry: 8 });
  assert.equal(s1, s2);
  assert.equal(s2.x, 5);
  assert.equal(s2.y, 6);
  let images = 0;
  const dctx = {
    globalAlpha: 1,
    drawImage() { images += 1; },
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, transform() {}, beginPath() {}, rect() {}, clip() {},
  };
  for (let i = 0; i < 50; i++) SW.draw(dctx, "sinner", 12, 90, 28, 96, 20, 40, 120, 0, 0.2, -0.2, i % 2 ? 0.5 : 0);
  assert.equal(images, 25 * 11 + 25 * 12);   // legs, body, arms; the wave crossfade adds one image on the odd calls
  assert.equal(made.length, built);
  assert.equal(dctx.globalAlpha, 1);
});
