/* No drawn body may do what a person cannot (src/body/human-limits.js). Run: jsc tests/human-limits.jsc.js
   Thrown at it: poses a person can do (must come back as they are), 6000 random impossible ones, a slide with the thighs almost flat, and a leg that
   drifts slowly out of range (nothing may jump). */
var window = globalThis; load("src/body/human-limits.js");
const HL = window.HumanLimits, V = (x, y, z) => ({ x, y, z }), H = 1.88, D = 180 / Math.PI; let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 12) print("FAIL " + m); } };
let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), add = (a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z), mul = (a, k) => V(a.x * k, a.y * k, a.z * k), N = a => mul(a, 1 / Math.hypot(a.x, a.y, a.z));
const L1 = 0.245 * H, L2 = 0.246 * H, hw = 0.06 * H;
/* a body from angles: q = { yaw of the shoulders, side, bend, legs: [flex, abd, knee, pitch] for R and L } */
function body(q) {
  const s = q.side / D, b = q.bend / D, up = N(V(Math.sin(s), Math.sin(b), Math.cos(s) * Math.cos(b))), pel = V(0, 0, 0.52 * H), ch = add(pel, mul(up, 0.288 * H)), y = q.yaw / D, J = { pelvis: pel, chest: ch, headTop: add(ch, mul(up, 0.18 * H)), ankleZ: 0.039 * H };
  for (const [k, o] of [["R", 1], ["L", -1]]) { const [fl, ab, kn, pt] = q[k].map(v => v / D), r = V(1, 0, 0);
    const th = V(o * Math.sin(ab), Math.cos(ab) * Math.sin(fl), -Math.cos(ab) * Math.cos(fl)), sh = V(o * Math.sin(ab), Math.cos(ab) * Math.sin(fl - kn), -Math.cos(ab) * Math.cos(fl - kn)); J["hip" + k] = add(pel, mul(r, o * hw)); J["knee" + k] = add(J["hip" + k], mul(th, L1)); J["ankle" + k] = add(J["knee" + k], mul(sh, L2));
    const f = V(0, Math.cos(fl - kn), Math.sin(fl - kn)); J["toe" + k] = add(J["ankle" + k], mul(N(add(mul(f, Math.cos(pt)), mul(sh, Math.sin(pt)))), 0.1 * H));
    J["shoulder" + k] = add(ch, V(o * Math.cos(y) * 0.15 * H, o * Math.sin(y) * 0.15 * H, 0)); const e = q["e" + k] / D; J["elbow" + k] = add(J["shoulder" + k], V(0, 0, -0.186 * H)); J["wrist" + k] = add(J["elbow" + k], V(0, Math.sin(e) * 0.146 * H, -Math.cos(e) * 0.146 * H)); J["hand" + k] = J["wrist" + k]; }
  const low = Math.min(J.ankleR.z, J.ankleL.z) - J.ankleZ; for (const k in J) if (J[k].x != null) J[k] = V(J[k].x, J[k].y, J[k].z - low); return J; }
const copy = J => JSON.parse(JSON.stringify(J)), S = { yaw: 0, side: 0, bend: 5, R: [20, 6, 25, 0], L: [5, 6, 15, 0], eR: 40, eL: 40 };
const over = a => { const o = []; for (const k in a) { const l = HL.LIM[k.replace(/[RL]$/, "")], t = /^hip/.test(k) ? 0.03 : 1; if (l && k !== "pelvisZ" && (a[k] < l[0] - t || a[k] > l[1] + t)) o.push(k + " " + a[k].toFixed(1)); } return o; };
for (const q of [S, { ...S, R: [60, 20, 70, 10], L: [-5, 15, 30, 30] }, { ...S, yaw: 30, side: 10, bend: 20 }, { ...S, R: [100, 5, 110, 0], L: [90, 5, 100, 0] }, { ...S, bend: -12, R: [-13, 6, 40, 20], L: [-10, 6, 55, 30] }]) { const A = body(q), J = HL.fit(copy(A), H, {}, 0, null, "R"); for (const k in A) if (A[k].x != null) ok(dist(A[k], J[k]) < 0.004, "a possible pose moved: " + k + " " + dist(A[k], J[k]).toFixed(3)); }
let worst = {}, left = 0, under = 0; const M = 6000;
for (let i = 0; i < M; i++) { const q = { yaw: rnd(-70, 70), side: rnd(-38, 38), bend: rnd(-15, 50), R: [rnd(-50, 140), rnd(-40, 70), rnd(0, 150), rnd(-60, 85)], L: [rnd(-50, 140), rnd(-40, 70), rnd(0, 150), rnd(-60, 85)], eR: rnd(0, 172), eL: rnd(0, 172) }, A = body(q), J = HL.fit(copy(A), H, {}, 0, null, "R"), v = over(HL.of(J, H));
  if (v.length) { left++; for (const s of v) { const k = s.split(" ")[0].replace(/[RL]$/, ""); worst[k] = (worst[k] || 0) + 1; } }
  for (const k of ["R", "L"]) { ok(Math.abs(dist(J["hip" + k], J["knee" + k]) - L1) < 1e-3 && Math.abs(dist(J["knee" + k], J["ankle" + k]) - L2) < 1e-3, "bone length"); if (J["ankle" + k].z < -0.001 && J["knee" + k].z > 0.2 * H) under++; ok(isFinite(J["toe" + k].z), "NaN"); }
  for (const k of ["chest", "shoulderR", "shoulderL", "pelvis"]) ok(dist(J[k], A[k]) < 1e-9, k + " moved"); }
print("random impossible poses still past a limit: " + left + " of " + M + " " + JSON.stringify(worst)); ok(left < M * 0.03, "too many left"); ok(under < 30, "ankles under the court: " + under);
{ const J = HL.fit(body({ ...S, R: [40, 72, 10, 0], L: [-10, 68, 5, 0] }), H, {}, 0, null, "R"), a = HL.of(J, H); ok(a.split < 116 && a.abdR < 56 && a.abdL < 56, "the flat slide: " + a.split.toFixed(0)); }
{ const st = {}; let p = null, mx = 0; for (let i = 0; i <= 240; i++) { const u = i / 240, J = HL.fit(body({ ...S, yaw: 60 * u, R: [20 + 30 * u, 6 + 50 * u, 25, 0], L: [5 - 45 * u, 6 - 30 * u, 15 + 40 * u, 60 * u] }), H, st, i / 120, null, "R"), A = body({ ...S, yaw: 60 * u, R: [20 + 30 * u, 6 + 50 * u, 25, 0], L: [5 - 45 * u, 6 - 30 * u, 15 + 40 * u, 60 * u] });
    if (p) for (const k of ["kneeR", "kneeL", "ankleR", "ankleL"]) mx = Math.max(mx, dist(J[k], p[k])); p = J; } ok(mx < 0.03, "a slow drift jumped " + mx.toFixed(3) + " m in one step"); print("fastest joint in a slow drift: " + (mx * 120).toFixed(1) + " m/s"); }
{ const A = body(S), sh = A.shoulderR; A.elbowR = add(sh, mul(N(V(0.25, -0.95, -0.2)), 0.186 * H)); A.wristR = add(A.elbowR, mul(N(V(-0.1, 0.5, -0.8)), 0.146 * H)); A.handR = A.wristR; const b0 = HL.of(A, H).backR, J = HL.fit(copy(A), H, {}, 0, null, "R"), b1 = HL.of(J, H).backR;
  ok(b0 > 62 && b1 <= 60.5 && dist(J.wristR, A.wristR) < 1e-9 && Math.abs(dist(J.elbowR, sh) - 0.186 * H) < 1e-6 && Math.abs(dist(J.elbowR, J.wristR) - 0.146 * H) < 1e-6, "elbow behind the back " + b0.toFixed(0) + " -> " + b1.toFixed(0)); }
{ const A = body(S), sh = A.shoulderL, d = N(V(-0.1, -0.99, -0.1)); A.elbowL = add(sh, mul(d, 0.186 * H)); A.wristL = add(A.elbowL, mul(d, 0.146 * H)); A.handL = add(A.wristL, mul(d, 0.05 * H)); const b0 = HL.of(A, H).backL, J = HL.fit(copy(A), H, {}, 0, null, "R"), b1 = HL.of(J, H).backL, K = HL.fit(copy(A), H, {}, 0, null, "L");
  ok(b0 > 70 && b1 <= 60.5 && Math.abs(dist(J.handL, sh) - dist(A.handL, sh)) < 1e-6 && Math.abs(dist(J.elbowL, J.wristL) - 0.146 * H) < 1e-6, "free arm straight behind him " + b0.toFixed(0) + " -> " + b1.toFixed(0)); ok(dist(K.handL, A.handL) < 1e-9, "the racket hand moved"); }
print(bad ? bad + " of " + n + " FAILED" : "ALL PASS (" + n + " checks)");
