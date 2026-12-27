/* THE TWEENER'S RULES (src/ball/tweener.js). Run: jsc tests/tweener.jsc.js */
load("src/ball/tweener.js"); const T = Tweener.T; let n = 0, bad = []; const ok = (c, m) => { n++; if (!c && bad.length < 12) bad.push(m); };
const lob = (y, cy, t1, t2, up, endZ, x = 0) => ({ lob: true, bounce: { x, y }, end: { x, y: cy, z: endZ }, t1, t2, kick: { side: 0, up } });
// where the ball is at shin height: after the top of the bounce, before the second bounce, on the ball's own path
for (const pace of [0.8, 1, 1.2]) for (const up of [0.6, 1, 1.4]) for (const y of [-9, -10.5, -11.4]) for (const cy of [-12.8, -14.2]) for (const endZ of [1.9, 2.3]) for (const x of [-3, 0, 2]) {
  const sh = lob(y, cy, 2, 1.1, up, endZ, x), c = Tweener.spot(sh, pace, 3); ok(c, "no spot"); if (!c) continue;
  ok(c.z <= T.z && c.z > T.z - 0.08, "height " + c.z); ok(c.t > sh.t1 && Math.abs(c.t - (sh.t1 + c.u * sh.t2)) < 1e-9, "time"); ok(Math.abs(c.y) > Math.abs(y), "he must run past the bounce"); ok(Tweener.spot(sh, pace, c.u - 0.01) === null, "never after the second bounce");
  ok(Tweener.open(sh, { x: 0, y: -4 }, -1, c), "open for a ball over your head"); ok(!Tweener.open(sh, { x: 0, y: c.y - 2 }, -1, c), "closed when you are already behind it"); ok(!Tweener.open({ ...sh, lob: false }, { x: 0, y: -4 }, -1, c), "only a lob"); }
ok(Tweener.spot(null, 1, 2) === null && Tweener.open(null, { y: 0 }, -1, null) === false, "no ball, no tweener");
// timing: clean around T.swing, then fair, then poor; never pressed again = poor
for (let t = 0; t < 2.5; t += 0.01) { const d = Math.abs(t - T.swing), g = Tweener.grade(t); if (Math.abs(d - T.clean) > 0.006 && Math.abs(d - T.fair) > 0.006) ok(g === (d < T.clean ? 2 : d < T.fair ? 1 : 0), "grade at " + t); } ok(Tweener.grade(null) === 0 && Tweener.grade(undefined) === 0, "no press is poor");
// the miss chance: better timing, closer ball and fresher legs always help; always a chance both ways
for (const d of [0, 0.3, 0.6, 1]) for (const f of [0, 0.5, 1]) { const o = [0, 1, 2].map(g => Tweener.outChance(g, d, f)); ok(o[0] > o[1] && o[1] > o[2], "timing order"); for (const g of [0, 1, 2]) { ok(o[g] > 0 && o[g] < 1, "0..1"); ok(Tweener.outChance(g, d + 0.2, f) >= o[g] && Tweener.outChance(g, d, Math.min(1, f + 0.3)) >= o[g], "distance and tiredness"); } }
print(bad.length ? "FAIL\n" + bad.join("\n") : `ALL PASS (${n})`);
