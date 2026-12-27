/* Towel breaks: who asks, where the hands go, and the ball kid who brings it. Run: jsc tests/towel.jsc.js */
load("src/court/towel.js"); load("src/court/ball-kids.js");
let n = 0, bad = 0; const ok = (c, w) => { n++; if (!c) { bad++; print("FAIL " + w); } };
const T = Towel.T, H = 1.85, d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/* who asks */
ok(!Towel.want({ sweat: 0.1, since: 9, long: 20, serving: true }, 0), "a dry player asks for a towel");
ok(!Towel.want({ sweat: 1, since: 1, long: 20, serving: true }, 0), "a second towel right after the first");
ok(Towel.want({ sweat: 0.5, since: 1, games: true }, 1), "no towel at a change of ends");
{ let k = 0, since = 9, seed = 11; for (let i = 0; i < 4000; i++) { seed = seed * 16807 % 2147483647; since++; if (Towel.want({ sweat: 0.75, since, long: i % 3 ? 6 : 12, serving: i % 12 < 6 }, seed / 2147483647)) { k++; since = 0; } } const every = 4000 / k; ok(every > 6 && every < 12, "a sweaty player takes the towel every " + every.toFixed(1) + " points"); print("a sweaty player: every " + every.toFixed(1) + " points"); }
/* the beats are in order and fit into the longer pause */
ok(T.reach < T.take && T.take < T.face && T.face < T.arm && T.arm < T.give && T.give < T.back && T.back < T.end, "the beats are out of order"); ok(Towel.TIME > T.give, "the next serve starts while he still has the towel");
/* the hands: every heading and both hands */
for (const a of [0, 1, 2.25, -2.25, 4]) for (const rs of ["R", "L"]) {
  const fs = rs === "R" ? "L" : "R", c = Math.cos(a), s = Math.sin(a), W = (r, f, z) => ({ x: 2 + (r * c - f * s) * H, y: -12 + (r * s + f * c) * H, z: z * H }), J = { chest: W(0, 0, 0.82) };
  for (const [q, sd] of [["R", 1], ["L", -1]]) { J["shoulder" + q] = W(sd * 0.112, 0, 0.82); J["elbow" + q] = W(sd * 0.13, -0.01, 0.65); J["hand" + q] = W(sd * 0.14, 0.02, 0.47); }
  const fr = Towel.frame(J); ok(Math.abs(fr.f.x + s) < 1e-6 && Math.abs(fr.f.y - c) < 1e-6, "frame: front is not where he faces");
  let was = null, top = 0; const face = W(0, 0.09, 0.91);
  for (let t = 0; t <= T.end; t += 1 / 120) { const h = Towel.hands(t, J, H, rs, fs);
    for (const q of ["R", "L"]) { const p = h.at[q]; ok(isFinite(p.x + p.y + p.z), "NaN at " + t); ok(d3(p, J["shoulder" + q]) < 0.357 * H * 1.03, "a hand out of reach at " + t.toFixed(2) + ": " + (d3(p, J["shoulder" + q]) / H).toFixed(3)); if (was) top = Math.max(top, d3(p, was[q]) * 120); }
    if (t > T.face && t < T.arm - 0.2) ok(d3(h.at[fs], face) < 0.09 * H, "the towel is not at his face at " + t.toFixed(2));
    ok(h.has === (t >= T.take && t < T.give), "who has the towel at " + t.toFixed(2)); was = h.at; }
  ok(top < 5.5, "a hand moves " + top.toFixed(1) + " m/s"); const e = Towel.hands(T.end, J, H, rs, fs).at; ok(d3(e.R, J.handR) < 1e-6 && d3(e.L, J.handL) < 1e-6, "his hands do not come back");
}
/* the ball kid: comes in time, never steps onto the court, goes home, and the other one still fetches the ball */
for (const end of [-1, 1]) for (const x of [-3.6, -0.9, 0.9, 3.6]) { const K = BallKids.make("hard"), side = Math.sign(x), k = K.towel(end, x + 0.7 * side, end * 12.2, 1); ok(k, "no kid"); if (!k) continue; let came = 0, deep = 99;
  K.drop({ x: 0, y: end * 13, z: 0.3 }, { x: 0.5, y: end * 4, z: 1 }); let fetched = 0;
  for (let t = 0; t < 9; t += 1 / 60) { K.step(1 / 60); deep = Math.min(deep, Math.abs(k.y)); if (k.state === "wait" && !came) came = t; if (t > 3.4) K.release(k, true); if (!K.ball && !fetched) fetched = t; }
  ok(came > 0 && came < 0.9 + T.take + 0.25, "the kid arrives after " + came.toFixed(2) + " s"); ok(deep > 11.9, "the kid stood on the court"); ok(k.state === "home" && !k.towel, "the kid did not go home"); ok(fetched > 0, "nobody fetched the ball"); }
/* he steps back while the player wipes his arm, and is there again to take the towel */
for (const end of [-1, 1]) for (const face of [0.9, 2.25, -2.0]) { const K = BallKids.make("hard"), k = K.towel(end, 2, end * 12.3, face); let out = 0; for (let t = 0; t < 1.7 + T.give + 0.9; t += 1 / 60) { const b = t - 1.7; k.aside = b > T.take + 0.12 && b < T.give - 0.24; K.step(1 / 60); if (b > T.arm - 0.18 && b < T.give - 0.26) out = out ? Math.min(out, Math.hypot(k.x - k.tx, k.y - k.ty)) : Math.hypot(k.x - k.tx, k.y - k.ty); if (b > T.give + 0.08) { ok(Math.hypot(k.x - k.tx, k.y - k.ty) < 0.02, "the kid is not there to take the towel"); break; } ok(Math.abs(k.y) >= 11.95 - 1e-9 || k.state === "bring", "the kid stepped onto the court"); }
  ok(out > 0.25, "the kid stands in the way of the racket: " + out.toFixed(2)); }
{ const K = BallKids.make("clay"); K.towel(1, 1, 12.5, 0); K.towel(1, -1, 12.5, 0); ok(K.towel(1, 0, 12.5, 0) === null, "a third kid out of nowhere"); }
print(bad ? bad + " FAILED of " + n : "ALL PASS (" + n + ")");
