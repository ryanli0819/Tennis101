// The 3D shoe. Run from the repo root: jsc tests/shoe.jsc.js
globalThis.window = globalThis; load("src/players/shoe.js");
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } }, dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, R = Math.random;
for (let k = 0; k < 3000; k++) {
  const H = 1.7 + R() * 0.4, a = R() * 2 * Math.PI, p = (R() * 110 - 75) * Math.PI / 180, dir = { x: Math.cos(a) * Math.cos(p), y: Math.sin(a) * Math.cos(p), z: Math.sin(p) };
  const K = Shoe.frame({ x: R() * 8, y: R() * 20 - 10, z: R() * 0.8 }, dir, H), h = K.at(0, 0, 0), t = K.at(1, 0, 0);
  ok(Math.abs(dot(K.f, K.s)) < 1e-9 && Math.abs(dot(K.f, K.u)) < 1e-9 && Math.abs(dot(K.s, K.u)) < 1e-9, "the shoe's axes are square");
  ok(K.u.z > 0 && K.s.z === 0, "the top of the shoe points up"); ok(h.z > -1e-9 && t.z > -1e-9, "never under the court");
  ok(Math.abs(Math.hypot(t.x - h.x, t.y - h.y, t.z - h.z) - Shoe.LEN * H) < 1e-9, "one length in every direction");
  ok((t.x - h.x) * dir.x + (t.y - h.y) * dir.y > 0, "the toe points where the foot points");
}
const flat = Shoe.frame({ x: 0, y: 0, z: Shoe.ANKLE * 1.9 }, { x: 0, y: 1, z: 0 }, 1.9); ok(Math.abs(flat.at(0.5, 0, 0).z) < 1e-9, "a planted foot is flat on the court");
ok(Shoe.levelDir({ x: 0, y: 0, z: 0.074 }, { x: 0, y: 0.25, z: 0 }, 1.9).z === 0, "ankle -> toe tip of a planted foot = flat");
ok(Shoe.levelDir({ x: 0, y: 0, z: 0.5 }, { x: 0, y: 0.05, z: 0.25 }, 1.9).z < -0.6, "toes hanging down stay down");
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
