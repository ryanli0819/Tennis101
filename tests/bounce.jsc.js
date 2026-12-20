// One bounce rule (Ryan, Dec 19): angle out is close to angle in, friction only slows, real gravity, no kink.  jsc tests/bounce.jsc.js
load("src/ball/bounce.js"); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
const B = { hard: 1, clay: 1.2, grass: 0.78 }, deg = a => a * 180 / Math.PI, r = (a, b) => a + Math.random() * (b - a), rows = {};
const shot = { drive: () => ({ type: "drive", z: r(0.6, 1.4), v: r(19, 30), by: r(6.5, 11.5), arc: r(4, 6) }), flat: () => ({ type: "drive", z: r(1.5, 2), v: r(28, 38), by: r(8, 11.5), arc: r(0.35, 1) }),
  slice: () => { const t = r(1.1, 1.6); return { type: "slice", z: 0.8, t, by: r(3, 9), arc: 3.1 * t * t, skew: 0.24 }; }, smash: () => ({ type: "smash", z: r(2.5, 3), v: r(27, 40), by: r(4, 9.5), arc: 0.3, fy: r(2, 10) }),
  lob: () => ({ type: "lob", z: 1, t: r(1.8, 2.4), by: r(9, 11.4), arc: 28, up: 1.25, ez: 2.3, cy: 13.5 }), serve: () => ({ type: "drive", isServe: true, z: 2.8, v: r(30, 46), by: r(4, 6.2), arc: 1, up: 0.5, ez: 0.85 }) };
for (const su in B) for (const k in shot) for (let i = 0; i < 400; i++) {
  const s = shot[k](), from = { x: r(-4, 4), y: -(s.fy || 12), z: s.z }, b = { x: r(-4, 4), y: s.by }, d = Math.hypot(b.x - from.x, b.y - from.y);
  const sh = { type: s.type, isServe: !!s.isServe, from, bounce: b, arc: s.arc, skew: s.skew || 0, curve: r(-0.5, 0.5), t1: s.t || d / s.v, kick: { up: s.up || 1, side: 0 }, end: { x: 0, y: s.cy || r(11.6, 13), z: s.ez || 1 } };
  const o = { surface: su, bounce: B[su] }, R = Bounce.rebound(sh, o); Bounce.settle(sh, o);
  const H = 3.6 * B[su] * sh.kick.up, z = u => sh.end.z * u + H * u * (1 - u), dead = Bounce.deadAt(sh, B[su]), t = sh.t2, name = su + " " + k;
  ok([sh.t2, sh.end.x, sh.end.y, sh.end.z, sh.kick.up, sh.kick.side, dead].every(Number.isFinite), name + " numbers");
  ok(Math.abs(2 * H / t / t - 9.81) < 1e-6, name + " real gravity"); ok(R.out < R.v, name + " friction slows it"); ok(R.up < R.down, name + " never gains height");
  ok(sh.end.z > 0.1 && (k === "lob" || sh.end.z < 2.2), name + " can be met " + sh.end.z.toFixed(2)); ok(z(dead) > -0.02, name + " never under the court");
  ok(Math.abs(sh.end.y) <= 15.6, name + " met on the court " + sh.end.y.toFixed(1)); ok(sh.t2 >= 0.1, name + " time");
  const inA = deg(Math.atan2(R.down, R.v)), outA = deg(Math.atan2(R.up, R.out));
  if (k === "smash" || k === "flat" || k === "drive") ok(Math.abs(inA - outA) < 12, `${name} angle ${inA.toFixed(0)} -> ${outA.toFixed(0)}`);
  const q = rows[name] = rows[name] || { in: 0, out: 0, peak: 0, t2: 0, z: 0, hold: 0, n: 0 }; q.in += inA; q.out += outA; q.peak += R.up * R.up / 19.62; q.t2 += t; q.z += sh.end.z; q.hold += R.out / R.v; q.n++;
}
for (const k in rows) { const q = rows[k]; print(k.padEnd(13) + ` in ${(q.in / q.n).toFixed(0)}  out ${(q.out / q.n).toFixed(0)} deg  peak ${(q.peak / q.n).toFixed(2)} m  keeps ${(100 * q.hold / q.n).toFixed(0)} %  met ${(q.t2 / q.n).toFixed(2)} s at ${(q.z / q.n).toFixed(2)} m`); }
const html = readFile("index.html"); ok(!/1\.28\b.*second bounce/.test(html), "the second bounce is the ball touching the court"); ok((html.match(/offCourt\(/g) || []).length === 2, "every planned shot bounces by the rule");
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
