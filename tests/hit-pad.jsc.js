// The hit pad (Slice over Left and Right): a side pressed early waits for the ball, lasts until you hit, and never sticks to a later ball.
// Run from the repo root: jsc tests/hit-pad.jsc.js
globalThis.window = globalThis; load("src/ball/routes.js"); load("src/controls/route-pick.js"); load("src/hud/hit-pad.js");
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c && bad++ < 20) print("FAIL " + m); };
const routes = (side, slice) => ShotRoutes.routesFor({ hitter: 0, side, handed: "R", contactH: 1, contactOffset: 0.15, balance: 1, skill: 12, from: { x: 0, y: -11 }, contactLat: 0.35, inDir: { x: 0, y: -1 }, slice }, { F: 1, reach: 1.53, shoulderH: 1.56, kneeH: 0.54, camSign: 1 });
for (const dir of ["left", "right"]) {
  const other = dir === "left" ? "right" : "left", p = RoutePick.create();
  ok(p.lit() === null, "nothing lit at first");
  p.wishFor(dir); ok(p.lit() === dir, "lit before the ball comes");
  for (const side of ["fh", "bh"]) for (const slice of [false, true]) { p.open(routes(side, slice)); ok(p.resolve().dir === dir && p.state().selId, `the ball goes ${dir} (${side} ${slice})`);
    p.update(routes(side === "fh" ? "bh" : "fh", !slice)); ok(p.resolve().dir === dir, "a change of stroke or slice keeps the side"); p.close(); ok(p.lit() === dir, "a let keeps it"); }
  p.open(routes("fh", false)); p.close(); p.spend(); ok(p.lit() === null, "your hit uses it up"); p.open(routes("fh", false)); ok(p.state().selId === null && p.resolve().dir === "center", "the next ball is free again");
  p.wishFor(dir); ok(p.resolve().dir === dir, "pressed while the ball comes"); p.wishFor(other); ok(p.resolve().dir === other && p.lit() === other, "changed his mind"); p.wishFor(null); ok(p.lit() === null && p.state().selId === null, "off again");
  p.wishFor(dir); p.choose("center"); ok(p.lit() === "center", "an arrow key overrules the button"); p.close(); ok(p.lit() === null, "and nothing is left of it");
  p.open(routes("bh", false)); p.choose(dir); ok(p.lit() === dir, "an arrow key lights the button"); p.close(); ok(p.lit() === null, "an arrow key is for one ball"); p.wishFor("center"); p.wishFor("up"); ok(p.lit() === null, "only real sides");
  p.open(routes("fh", false)); p.wishFor(dir); p.clear(); p.close(); ok(p.lit() === null, "clear ends it");
}
/* the buttons themselves, on a page made of plain objects */
const made = k => { const o = { k, cls: new Set(), attr: {}, on: {}, addEventListener(t, f) { o.on[t] = f; }, setAttribute(a, v) { o.attr[a] = v; }, classList: { toggle(c, v) { v ? o.cls.add(c) : o.cls.delete(c); } } }; return o; };
const b = { slice: made("slice"), left: made("left"), right: made("right") }, el = { hidden: true, writes: 0, classList: { toggle(c, v) { el[c] = v; } }, style: { setProperty() { el.writes++; } }, addEventListener() {}, querySelector: q => b[q.match(/"(\w+)"/)[1]] }, got = [];
const pad = HitPad.create(el, { onDir: d => got.push(d), onSlice: () => got.push("slice") }), tap = (k, button = 0) => { let stopped = 0; b[k].on.pointerdown({ button, preventDefault() { stopped++; } }); b[k].on.click({ detail: 1 }); return stopped; };
ok(tap("left") === 1 && tap("slice") === 1 && tap("right") === 1 && got.join() === "left,slice,right", "one press, one pick: " + got); tap("left", 2); ok(got.length === 3, "a right click does nothing"); b.left.on.click({ detail: 0 }); ok(got.length === 4, "a screen reader can press it");
pad.sync({ show: true, dir: "left", slice: true, color: "#fff" }); ok(!el.hidden && b.left.cls.has("on") && !b.right.cls.has("on") && b.slice.attr["aria-pressed"] === "true", "shows what is picked");
pad.sync({ show: true, dir: "left", slice: true, color: "#fff" }); ok(el.writes === 1, "writes only when something changed"); pad.sync({ show: true, dir: null, slice: false, color: "#fff", thin: true }); ok(el.thin === true && !b.left.cls.has("on"), "see-through over your player"); pad.sync({ show: false }); ok(el.hidden && pad.hidden(), "goes away for the serve menu");
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
