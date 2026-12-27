// A ball down the middle is a forehand (Ryan, Dec 27: "when the ball is in the middle, favour the forehand"), for right- and left-handers, near and far.
// Run from the repo root: jsc tests/forehand-first.jsc.js
const html = readFile("index.html"); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
const line = re => { const m = html.match(re); if (!m) throw new Error("not found: " + re); return m[0]; };
const src = line(/const FOREHAND = \{[^\n]*/) + "\n" + line(/const isForehand = [^\n]*/) + "\n" + html.slice(html.indexOf("function strokeSpot(i, sh) {"), html.indexOf("\n}", html.indexOf("function strokeSpot(i, sh) {")) + 2);
const make = (pos, lefty) => new Function("pos", "sideSign", "handSign", "PLAYERS", "BODY", src + "; return { FOREHAND, isForehand, strokeSpot };")(pos, i => i === 0 ? -1 : 1, P => P.lefty ? -1 : 1, [{ lefty }, { lefty }], [{ top: 6.5 }, { top: 6.5 }]);
for (const lefty of [false, true]) for (const i of [0, 1]) {
  const Rs = (i === 0 ? 1 : -1) * (lefty ? -1 : 1), who = (lefty ? "left" : "right") + "-hander " + (i ? "far" : "near");
  const at = { x: 0, y: i ? 12 : -12 }, g = make([at, at], lefty), F = g.FOREHAND;
  ok(g.isForehand(0), who + ": a ball at his navel is a forehand"); ok(g.isForehand(-0.25), who + ": a little to the backhand side is still a forehand");
  ok(!g.isForehand(-0.6), who + ": a clear backhand stays a backhand"); ok(!g.isForehand(-0.05, true) && g.isForehand(0.05, true), who + ": a volley keeps the line in the middle");
  const slow = x => ({ t: 0, t1: 1.2, t2: 0.5, end: { x, y: at.y } }), lat = (x, s) => (x - s.x) * Rs;
  let s = g.strokeSpot(i, slow(0)); ok(lat(0, s) > 0.4, who + ": he steps round a middle ball and leaves room for the forehand"); ok(Math.abs(Math.abs(s.x) - F.room) < 1e-9, who + ": beside the ball, not on it");
  s = g.strokeSpot(i, slow(-3 * Rs)); ok(lat(-3 * Rs, s) < 0 || Math.abs(s.x - at.x) < 3 + F.room, who + ": a wide backhand is not run round");
  ok(lat(-3 * Rs, s) < 0, who + ": wide on the backhand side he hits a backhand"); s = g.strokeSpot(i, slow(3 * Rs)); ok(lat(3 * Rs, s) > 0, who + ": wide on the forehand side he hits a forehand");
  s = g.strokeSpot(i, { t: 0, t1: 0.05, t2: 0.05, end: { x: 4, y: at.y } }); ok(s.x === 4, who + ": with no time he runs straight at the ball");
}
ok(!/lat >= 0 \?/.test(html.slice(html.indexOf("function strokeFK"), html.indexOf("function strokeFK") + 9000)), "no second forehand line in strokeFK");
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
