// You can always pick left AND right (Ryan, Dec 18), and a full-stretch ball goes to the picked side.
// Run from the repo root: jsc tests/both-sides.jsc.js
globalThis.window = globalThis; load("src/ball/routes.js"); load("src/controls/route-pick.js");
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c && bad++ < 10) print("FAIL " + m); };
for (const side of ["fh", "bh"]) for (const handed of ["R", "L"]) for (const hitter of [0, 1]) for (const camSign of [1, -1])
for (const off of [-3, -0.6, 0.15, 0.8, 2]) for (const h of [0.1, 0.5, 1, 1.8, 2.6]) for (const balance of [0, 1])
for (const skill of [1, 10, 12, 20]) for (const x of [-6, -3, 0, 3, 6]) for (const y of [2, 9, 15]) for (const slice of [false, true]) {
  const F = hitter ? -1 : 1, rs = ShotRoutes.routesFor({ hitter, side, handed, contactH: h, contactOffset: off, balance, skill, from: { x, y: -F * y }, contactLat: 0.35, inDir: { x: 0, y: -F }, slice },
    { F, reach: 1.53, shoulderH: 1.56, kneeH: 0.54, camSign });
  const pick = RoutePick.create(); pick.open(rs);
  for (const d of ["left", "center", "right"]) {
    ok(pick.choose(d) && pick.resolve().dir === d, `${d} can be picked (${[side, handed, off, h, balance, x, y, slice]})`);
    if (d !== "center") ok(Math.sign(pick.resolve().target.x * camSign) === (d === "left" ? -1 : 1), d + " lands on that side of the screen");
  }
  ok(rs.every(r => !r.tough || r.risk === 2), "a tough side costs the most risk");
  ok(rs.filter(r => !r.tough).length >= 2, "the hard computer still has two");
}
const src = readFile("index.html").match(/let sideAim = null;\nconst toSide = [^\n]*/)[0];
const toSide = new Function("clamp", src + "; return (s, x) => { sideAim = s; return toSide(x); };")((v, a, b) => Math.min(b, Math.max(a, v)));
for (let x = -3.9; x <= 3.9; x += 0.1) {
  ok(toSide(-1, x) <= -1.4 && toSide(1, x) >= 1.4 && Math.abs(toSide(0, x)) <= 0.9, "stretched ball goes to the picked side");
  ok(toSide(null, x) === x, "nothing picked: unchanged");
}
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
