// Line calls and challenge rules. Run from the repo root: jsc tests/line-calls.jsc.js
globalThis.window = globalThis; load("src/court/line-calls.js");
const L = LineCalls; let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
ok(L.isIn({ x: 4.115, y: 5 }) && L.isIn({ x: -4.115, y: -5 }), "on the sideline = in");
ok(L.isIn({ x: 0, y: 11.885 }) && L.isIn({ x: 0, y: -11.96 }), "on the baseline = in");
const reach = L.LINE.side / 2 + L.LINE.touch;
ok(L.isIn({ x: 4.115 + reach - 0.001, y: 5 }) && !L.isIn({ x: 4.115 + reach + 0.001, y: 5 }), "in exactly while the ball touches the paint");
const box = { side: 1, sy: -1 };
ok(L.isIn({ x: 2, y: -6.4 }, box) && L.isIn({ x: 0, y: -4 }, box) && L.isIn({ x: 4.115, y: -4 }, box), "serve on the box lines = in");
ok(!L.isIn({ x: 2, y: -6.55 }, box) && !L.isIn({ x: -0.2, y: -4 }, box) && !L.isIn({ x: 4.3, y: -4 }, box), "serve past the box lines = out");
for (let k = 0; k < 4000; k++) { const side = Math.random() < 0.5, x = side ? (Math.random() < 0.5 ? -1 : 1) * (4.25 + Math.random() * 0.75) : Math.random() * 8 - 4, y = side ? 6 + Math.random() * 5 : 12.2 + Math.random() * 1.2;
  const p = L.clearOut(x, y); ok(!L.isIn(p) && L.margin(p) <= -0.079, "a rolled miss lands clearly out"); }
// the oval mark: touches the paint exactly when the ball is in, whatever the direction and the steepness; always longer than wide
for (let k = 0; k < 4000; k++) { const a = Math.random() * 2 * Math.PI, ux = Math.cos(a), uy = Math.sin(a), sv = Math.random() < 0.5, b = sv ? box : null;
  const p = sv ? { x: Math.random() * 4.8 - 0.4, y: -Math.random() * 6.8 } : { x: Math.random() * 9 - 4.5, y: 11.885 + Math.random() - 0.5 }, e = L.edges(p, b).reduce((x, y) => (y.m < x.m ? y : x));
  const o = L.mark(ux, uy, e.line, Math.random() * 1.3), flat = e.at.x == null, n = flat ? uy : ux, t = flat ? ux : uy, reachO = Math.hypot(o.len * n, o.wid * t);
  ok(Math.abs(reachO - L.LINE.touch) < 1e-9, "the mark reaches exactly touch toward the line"); ok(o.len / o.wid > 1.34, "the mark is an oval"); }
let wrong = 0; for (let k = 0; k < 20000; k++) { const j = L.judge({ x: 4.115 + L.LINE.side / 2 + L.LINE.touch, y: 5 }); if (j.truthIn !== j.calledIn) wrong++; } ok(wrong / 20000 < 0.025, "judges at least ~98 % right on the very limit");
for (let k = 0; k < 2000; k++) { const j = L.judge({ x: 3.5, y: 5 }); ok(j.calledIn, "a clear ball is never called wrong"); }
const R = o => ({ hitter: 0, recv: 1, net: false, truthIn: true, calledIn: false, m: 0.05, scored: true, serveNo: 0, clean: false, ...o });
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " " + JSON.stringify(a));
ok(L.contestable(R({})) === 0 && L.contestable(R({ calledIn: true })) === 1 && L.contestable(R({ calledIn: true, m: 2 })) === null && L.contestable(R({ net: true })) === null, "who may contest");
eq(L.resolve(R({ calledIn: true })), { ok: false, undo: false, award: null, no: null }, "call stands");
eq(L.resolve(R({})), { ok: true, undo: true, award: null, no: 1 }, "wrong OUT, reachable: replay");
eq(L.resolve(R({ clean: true })), { ok: true, undo: true, award: 0, no: 1 }, "wrong OUT, clean winner: the point");
eq(L.resolve(R({ scored: false, serveNo: 1 })), { ok: true, undo: false, award: null, no: 1 }, "wrong FAULT on a first serve: serve again");
eq(L.resolve(R({ truthIn: false, calledIn: true })), { ok: true, undo: true, award: 1, no: 1 }, "winner that was out: the receiver's point");
eq(L.resolve(R({ truthIn: false, calledIn: true, serveNo: 1 })), { ok: true, undo: true, award: null, no: 2 }, "first-serve ace that was out: second serve");
eq(L.resolve(R({ truthIn: false, calledIn: true, serveNo: 2 })), { ok: true, undo: true, award: 1, no: 1 }, "second-serve ace that was out: double fault");
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
