// Long volleys (Ryan, Dec 26): deep, behind the opponent, met where the ball really is.  jsc tests/volley.jsc.js
load("src/ball/volley.js"); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) print("FAIL " + m); } };
const V = Volley.V, r = (a, b) => a + Math.random() * (b - a), SGL = 4.115, L = 11.885, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const html = readFile("index.html"), flightZ = eval("(" + html.match(/const flightZ = (\(sh, u\) => [^;]+);/)[1] + ")");   // the game's own flight formula, never a copy

// 1. aim: always in, always deep, on the receiver's side
const depth = [], room = [];
for (let i = 0; i < 20000; i++) {
  const sign = i % 2 ? 1 : -1, opp = { x: r(-6, 6), vx: i % 3 ? r(-7, 7) : 0 }, side = [null, null, -1, 0, 1][i % 5], a = Volley.aim({ opp, side, sign });
  ok(Math.abs(a.x) <= V.wide && V.wide < SGL - 0.2, "inside the sidelines " + a.x.toFixed(2)); ok(a.y * sign >= V.deep[0] && a.y * sign <= V.deep[1] && V.deep[1] < L - 0.5, "deep and in " + a.y.toFixed(2)); depth.push(a.y * sign);
  // 2. behind him: the side he is running away from; a man who stands gets the open side
  if (side == null && Math.abs(opp.vx) > V.moving && Math.abs(opp.x) < V.wide) { const b = (opp.x - a.x) * Math.sign(opp.vx); ok(b > 0, `behind a runner at ${opp.x.toFixed(1)} going ${opp.vx.toFixed(1)}: ${a.x.toFixed(1)}`);
    if (V.wide + Math.sign(opp.vx) * opp.x >= V.step[1]) ok(b >= V.step[0] - 1e-9, "well behind him " + b.toFixed(2)); room.push(b); }
  if (side == null && Math.abs(opp.vx) <= V.moving && opp.x) ok(a.x * opp.x < 0 && Math.abs(a.x) >= V.stand[0], "the open side of a man who stands");
  // 3. your picked side wins over everything
  if (side) ok(a.x * side >= V.stand[0], "picked side " + side + " -> " + a.x.toFixed(2)); if (side === 0) ok(Math.abs(a.x) <= 0.8, "picked the middle " + a.x.toFixed(2));
}

// 4. pace: a half swing in range; a ball at the shoelaces is only lifted back
const pace = z => mean(Array.from({ length: 500 }, () => Volley.pace({ q: 0.8, z })));
for (let i = 0; i < 5000; i++) { const s = Volley.pace({ q: r(0, 1), z: r(0.2, 2.2), mom: r(-2, 6) * 0.7, bonus: r(-1, 1), posture: r(0, 1), legs: r(0.88, 1) }); ok(s >= V.min * 0.88 && s <= 36, "pace " + s.toFixed(1)); }
const pc = [0.3, 0.6, 1.0, 1.5].map(pace); ok(pc[0] < pc[1] - 1 && pc[1] < pc[2] - 1, "a low ball goes slower " + pc.map(x => x.toFixed(1))); ok(Math.abs(pc[2] - pc[3]) < 0.4, "above " + V.low + " m the height costs nothing");
ok(Volley.pace({ q: 1, z: 1.2, rnd: () => 0.5 }) > Volley.pace({ q: 0.2, z: 1.2, rnd: () => 0.5 }), "set feet hit harder");
ok(Volley.pace({ q: 1, z: 1.2, mom: 3, rnd: () => 0.5 }) > Volley.pace({ q: 1, z: 1.2, mom: 0, rnd: () => 0.5 }), "his own run goes into the ball");

// 5. meet: the moment foretold is the moment the game's own rule (stepRally: in reach and passing, or very near) hits it, on the flight formula
const shot = side => { const from = { x: r(-3, 3), y: -side * r(9, 12.5), z: r(0.6, 1.4) }, bounce = { x: r(-3.5, 3.5), y: side * r(7, 11) }, d = Math.hypot(bounce.x - from.x, bounce.y - from.y), t1 = d / r(18, 28);
  return { from, bounce, t1, t: 0, curve: r(-0.4, 0.4), arc: 4.9 * t1 * t1 * r(0.9, 1.2), skew: 0 }; };
const rule = side => ({ reach: 1.55, near: 0.7, top: 2.3, side, flightZ, run: 5 });
const played = (sh, me, o) => { let prev = Infinity; for (let t = 1 / 60; t < sh.t1; t += 1 / 60) { const u = t / sh.t1, b = { x: sh.from.x + (sh.bounce.x - sh.from.x) * u + sh.curve * Math.sin(Math.PI * u), y: sh.from.y + (sh.bounce.y - sh.from.y) * u, z: flightZ(sh, u) };
  if (Math.sign(b.y) !== o.side || b.z <= 0.2 || b.z >= o.top) continue; const d = Math.hypot(b.x - me.x, b.y - me.y), passing = d > prev; prev = d; if (d <= o.reach && (passing || d < o.near)) return { t, ...b }; } return null; };
let met = 0, missed = 0, off = 0;
for (let i = 0; i < 4000; i++) {
  const side = i % 2 ? 1 : -1, sh = shot(side), o = rule(side), me = { x: r(-3, 3), y: side * r(2, 6), vx: 0, vy: 0 }, m = Volley.meet(sh, me, o), g = played(sh, me, o);
  ok(!m === !g, "meet and the game agree whether he gets a racket on it"); if (!m) { missed++; continue; } met++;
  const u = m.t / sh.t1; ok(Math.abs(m.z - flightZ(sh, u)) < 1e-9 && Math.abs(m.y - (sh.from.y + (sh.bounce.y - sh.from.y) * u)) < 1e-9, "the spot lies on the ball's path");
  off = Math.max(off, Math.abs(m.t - g.t)); ok(Math.abs(m.t - g.t) < 0.03, "the moment is the game's own: " + (m.t - g.t).toFixed(3)); ok(Math.hypot(m.x - me.x, m.y - me.y) <= o.reach && Math.sign(m.y) === side && m.z > 0.2 && m.z < o.top, "in reach, on his side, a volley's height");
  sh.t = Math.floor(m.t * 30) / 60; const later = Volley.meet(sh, me, o); ok(later && Math.abs(later.t + sh.t - m.t) < 0.03, "asked again half way, the same moment"); sh.t = 0;
  ok(!Volley.meet({ ...sh, isServe: true }, me, o) && !Volley.meet({ ...sh, bounced: true }, me, o) && !Volley.meet(null, me, o), "never a serve, never after the bounce");
  ok(!Volley.meet(sh, me, { ...o, smash: () => true }) || u <= 0.5, "a ball he can smash is not a volley");
  const s = Volley.spot(sh, me, o); if (s) { ok(Math.sign(s.y) === side && Math.abs(s.y) >= 1.3 && Math.abs(s.z - flightZ(sh, (s.t + sh.t) / sh.t1)) < 1e-9, "his spot is on his side, off the net, on the path"); ok(s.d <= o.run * s.t + 0.5 * o.reach + 1e-9, "he can get there"); }
}
ok(met > 400 && missed > 100, "both cases were tried " + met + " / " + missed);

// 6. comesIn: always out of the question from deep; near the net nearly always; between, the share
const rate = y => { let k = 0; for (let i = 0; i < 4000; i++) if (Volley.comesIn(i % 2 ? y : -y)) k++; return k / 4000; }, N = V.net;
ok(rate(N.from + 0.01) === 0 && rate(12.5) === 0, "never comes in from behind " + N.from + " m"); ok(Math.abs(rate((N.near + N.from) / 2) - N.share) < 0.05, "comes in off a short ball: the share"); ok(Math.abs(rate(N.near - 0.1) - N.stay) < 0.04 && N.stay > N.share, "already near, he stays");
ok(N.y > 1.5 && N.y < N.near && V.stepIn.min >= 1.3, "he stands off the net");

print(`aim    depth ${Math.min(...depth).toFixed(2)}-${Math.max(...depth).toFixed(2)} m, ${mean(room).toFixed(1)} m behind a runner on average\npace   ${pc.map((x, i) => x.toFixed(1) + " m/s at " + [0.3, 0.6, 1.0, 1.5][i] + " m").join(", ")}\nmeet   ${met} met, ${missed} out of reach, at most ${(off * 1000).toFixed(0)} ms from the game's own contact\ncomes  ${[12, 8, 5].map(y => (100 * rate(y)).toFixed(0) + " % from " + y + " m").join(", ")}`);
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
