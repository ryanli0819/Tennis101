/* ServeSmooth (src/serve/serve-smooth.js): run with jsc tests/serve-smooth.jsc.js from the repo root. */
load("src/serve/serve-smooth.js");
let bad = 0; const ok = (c, m) => { if (!c) { bad++; print("FAIL " + m); } };
const L = { thigh: 0.46, shank: 0.46, arm: 0.32, fore: 0.27 }, C = 0.9;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
const V = (x, y, z) => ({ x, y, z }), add = (a, d, l) => { const n = Math.hypot(...d) || 1; return V(a.x + d[0] / n * l, a.y + d[1] / n * l, a.z + d[2] / n * l); }, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/* a body whose arms swing and whose trunk leans, with tracker shake on the arms */
function pose(t, shake) { const p = {}, n = () => rnd() * shake; for (const [s, q] of [["left", -1], ["right", 1]]) {
    p[s + "Hip"] = V(q * 0.09, 0, 0.95); p[s + "Knee"] = add(p[s + "Hip"], [0, 0.1, -1], L.thigh); p[s + "Ankle"] = add(p[s + "Knee"], [0, -0.1, -1], L.shank); p[s + "Toe"] = add(p[s + "Ankle"], [0, 1, -0.3], 0.2);
    p[s + "Shoulder"] = V(q * 0.2, 0.05 * Math.sin(3 * t), 1.5); const a = 2 * Math.sin(2.2 * t) * q; p[s + "Elbow"] = add(p[s + "Shoulder"], [q * 0.8 + n(), Math.cos(a) + n(), Math.sin(a) + n()], L.arm); p[s + "Wrist"] = add(p[s + "Elbow"], [q * 0.5 + n(), Math.cos(a + 0.5) + n(), Math.sin(a + 0.5) + n()], L.fore); p[s + "Hand"] = add(p[s + "Wrist"], [q, 1, 0.2], 0.08); }
  p.nose = V(0, 0.1, 1.72); return p; }
function run(shake, change) { const T = ServeSmooth.make(-0.5, 1.6, C, -0.2, "right", 1.88), out = []; let most = 0;
  for (let t = -0.5; t < 1.6; t += 1 / 120) { let n = 0, q; if (change && out.length === 60) T.redo(t); while ((q = T.need(t)) != null) { T.add(pose(q, shake)); if (++n > 400) { ok(false, "need() never ends"); break; } } most = Math.max(most, n); out.push([t, T.at(t)]); } return { out, most }; }
const acc = (o, j) => { let s = 0, n = 0; for (let k = 1; k < o.length - 1; k++) if (Math.abs(o[k][0] - C) > 0.4) { const f = q => o[k + 1][1][j][q] - 2 * o[k][1][j][q] + o[k - 1][1][j][q]; s += f("x") ** 2 + f("y") ** 2 + f("z") ** 2; n++; } return Math.sqrt(s / n) * 14400; };
const A = run(0.3), P = run(0), raw = A.out.map(([t]) => [t, pose(t, 0.3)]);
for (const j of ["leftWrist", "rightWrist"]) ok(acc(A.out, j) < acc(raw, j) / 12, j + ": shake not taken out (" + acc(A.out, j).toFixed(0) + " of " + acc(raw, j).toFixed(0) + ")");
for (const [t, o] of A.out) for (const s of ["left", "right"]) for (const [a, b, l] of [["Hip", "Knee", L.thigh], ["Knee", "Ankle", L.shank], ["Shoulder", "Elbow", L.arm], ["Elbow", "Wrist", L.fore]]) ok(Math.abs(dist(o[s + a], o[s + b]) - l) < 0.02, s + a + " changes length at " + t.toFixed(2));
{ const T = ServeSmooth.make(-0.5, 1.6, C, -0.2, "right", 1.88); let q; while ((q = T.need(C)) != null) T.add(pose(q, 0)); ok(dist(T.at(C).rightWrist, pose(C, 0).rightWrist) < 0.01, "the racket hand moved at contact"); }
for (const [t, o] of P.out) for (const n in o) ok(isFinite(o[n].x + o[n].y + o[n].z), n + " is not a number at " + t);
for (const [t, o] of A.out) ok(dist(o.leftAnkle, pose(t, 0).leftAnkle) < 0.005, "a planted foot moved at " + t.toFixed(2));
ok(A.most <= 12, "too much work in one frame: " + A.most);
{ const R = run(0, true).out; let v = 0; for (let k = 1; k < R.length; k++) v = Math.max(v, dist(R[k][1].leftWrist, R[k - 1][1].leftWrist)); ok(v < 0.06, "a new serve type makes the arm jump: " + v.toFixed(3)); }
print(bad ? bad + " FAILED" : "ALL PASS");
