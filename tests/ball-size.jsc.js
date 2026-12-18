// The ball's size on screen and the challenge replay's flight. Run from the repo root: jsc tests/ball-size.jsc.js
globalThis.window = globalThis; load("src/court/line-calls.js"); load("src/hud/var-review.js");
const html = readFile("index.html"), src = html.match(/const BALL_R = [\s\S]*?function ballRadiusPx\([^\n]*/)[0];
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
for (const PX of [1, 2]) {
  const r = new Function("LineCalls", "PX", src + "; return ballRadiusPx;")(LineCalls, PX), F = 215.46 * PX, s = y => F / (y + 19);
  const near = r({ s: s(-11.885) }) / PX, far = r({ s: s(11.885) }) / PX;
  ok(near > far * 1.8, "near clearly bigger than far"); ok(near < 2, "near not too big"); ok(far > 0.6, "far never too small");
  ok(Math.abs(near / (s(-11.885) / PX * 0.05) - 1) < 0.1, "near the camera it is a fist wide");
  let last = r({ s: s(-14) }); for (let y = -14; y < 16; y += 0.25) { const v = r({ s: s(y) }); ok(v <= last + 1e-12 && last / v < 1.06, "shrinks smoothly, no step at y = " + y); last = v; }
  ok(r({ s: 4000 * PX }) <= 18 * PX, "the cap holds on close cameras");
}
for (const w of ["BALL_CROWD", "ballBoost", "halo:"]) ok(!html.includes(w), "no " + w + " in index.html");
ok(!/#11160c|rgba\(10,14,22/.test(readFile("src/camera/lob-view.js")), "no dark rim on a lob");
for (let k = 0; k < 2000; k++) {                      // the replay flies the match's own path
  const R = Math.random, p = { from: { x: R() * 8 - 4, y: -12, z: 0.5 + R() * 2 }, bounce: { x: R() * 8 - 4, y: 4 + R() * 8 }, end: { x: 0, y: 14, z: 1.2 }, t1: 0.4 + R(), t2: 0.5, arc: 1 + R() * 8, curve: R() - 0.5, side: 0, up: 1.5 };
  const f = VarReview.flight(p), a = f.at(0), b = f.at(p.t1), c = f.at(p.t1 - 1e-5), d = Math.hypot(b.x - c.x, b.y - c.y);
  ok(Math.hypot(a.x - p.from.x, a.y - p.from.y, a.z - p.from.z) < 1e-9, "starts at the racket"); ok(Math.hypot(b.x - p.bounce.x, b.y - p.bounce.y, b.z) < 1e-9, "lands on the bounce");
  ok(Math.hypot((b.x - c.x) / d - f.dir.x, (b.y - c.y) / d - f.dir.y) < 1e-3, "the print points along the landing direction");
}
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
