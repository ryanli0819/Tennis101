/* Ball kids: a net kid runs on only for a ball that stays near the net. Run: jsc tests/ball-kids.jsc.js */
load("src/court/ball-kids.js");
let n = 0, bad = 0; const ok = (c, w) => { n++; if (!c) { bad++; print("FAIL " + w); } };
let seed = 7; const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
for (const s of ["hard", "clay", "grass"]) for (let i = 0; i < 120; i++) {
  const K = BallKids.make(s), net = i % 2 === 0, side = i % 4 < 2 ? 1 : -1;
  if (net) K.drop({ x: R(-4, 4), y: side * 0.08, z: R(0.2, 0.9) }, { x: 0, y: side * 1.2, z: 0 });
  else K.drop({ x: R(-4, 4), y: side * R(9, 13), z: R(0.1, 1.2) }, { x: R(-3, 3), y: side * R(10, 26), z: R(0, 5) });
  let ran = false, thru = false, t = 0, fetched = 0, cross = 0, was = K.kids.map(k => k.y);
  for (; t < 14; t += 1 / 60) { K.step(1 / 60); if (!K.ball && !fetched) fetched = t;
    K.kids.forEach((k, j) => { if (k.job === "net" && k.state !== "home") ran = true; if (Math.sign(was[j]) !== Math.sign(k.y) && Math.abs(k.x) < 6.4) cross++; was[j] = k.y; if (k.job === "back" && Math.abs(k.y) < 11.885) thru = true; if (!Number.isFinite(k.x + k.y)) bad++; }); }
  ok(ran === net, s + " " + i + (net ? ": nobody fetched a net ball" : ": a net kid ran on for a ball at the back")); ok(!cross, s + " " + i + ": a kid ran through the net"); ok(!thru, s + " " + i + ": a back kid stepped onto the court");
  if (net) { ok(fetched > 0, s + " " + i + ": the net ball was never picked up"); ok(!K.busy, s + " " + i + ": the kid never got home"); }
}
print(bad ? bad + " FAILED of " + n : "ALL PASS (" + n + ")");
