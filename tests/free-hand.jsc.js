// The free hand leaves the racket and comes back over several pictures, never in one (Dec 27: it moved half a metre in one frame when he started to run).
// Run from the repo root: jsc tests/free-hand.jsc.js
const html = readFile("index.html"); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
const i0 = html.indexOf("const FREE_S = "), i1 = html.indexOf("\n}", i0) + 2; ok(i0 > 0 && i1 > i0, "holdFree is in the page");
let T = 0; const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), G = {};
const hold = new Function("clamp", "g", html.slice(i0, i1).replace(/gameT/g, "g.t") + "; return holdFree;")(clamp, G);
for (const dt of [1 / 60, 1 / 30]) { const p = { x: 0, y: -12 }, sw = { dir: 1, up: 0, arm: 0 }, throat = { mode: "throat", point: { x: 0.4, y: -11.9, z: 1.4 } }, swing = { mode: "swing" }; G.t = 5; let w = 1, s;
  for (let k = 0; k < 20; k++) { G.t += dt; s = hold(p, throat, sw); } ok(s.w === 1 && s.point === throat.point, "held: the hand is on the racket");
  for (let k = 0; k < 20; k++) { G.t += dt; p.x += 5 * dt; s = hold(p, swing, sw); ok(w - s.w <= dt / 0.16 * 1.6 + 1e-9 && s.w <= w, "it lets go bit by bit"); ok(Math.abs(s.point.x - p.x - 0.4) < 1e-9, "from a spot that moves with him"); w = s.w; } ok(w === 0, "then the arm swings freely");
  for (let k = 0; k < 20; k++) { G.t += dt; s = hold(p, throat, sw); ok(s.w >= w && s.w - w <= dt / 0.16 * 1.6 + 1e-9, "and takes hold bit by bit"); w = s.w; } ok(w === 1, "and holds again");
  G.t += 3; ok(hold(p, swing, sw).w === 0, "a cut in time starts afresh"); }
const rig = readFile("src/body/sprite-rig.js"); ok(/hw = fr\.w == null \? \(held \? 1 : 0\) : fr\.w/.test(rig) && /mixI\(S\.freeS, freeS, fr\.point, hw\)/.test(rig), "the rig mixes the two places by w");
const part = readFile("src/court/particles.js"); ok(/!\(o\.slide > 0\) \|\| !o\.down/.test(part), "a slide that starts with a jump in place still sets up its drag lines");
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
