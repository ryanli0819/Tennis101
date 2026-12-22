/* LINE CALLS and the VAR CHALLENGE rules (Ryan, Dec 11: "make the lines thicker ... when the ball lands on the line, it counts
   it as out, create a VAR system and have a button or function to contest the call").
   Pure rules, no drawing: index.html asks, src/hud/var-review.js shows the replay, src/court/officials.js shows the judges.

   ONE RULE for every bounce (serve, drive, smash, lob): the ball is IN when the ball you see touches the paint.
     LINE.side / LINE.base: painted width, m. GAME-DESIGN: real lines are 2.5-5 cm, the baseline up to 10 cm (ITF Rules of Tennis,
       rule 1); these are wider so they read on a small screen.
     LINE.touch: the drawn ball's radius, m (index.html BALL_R reads it from here, a fist): what you see is what is called.
   The COURT numbers are the middle of each line.

   margin(bounce, box) > 0 = in, by that many metres; < 0 = out. box = the service box for a serve, null for a rally ball.

   LINE JUDGES ARE HUMAN: a ball within JUDGE.zone of the limit may be called wrong (chance JUDGE.err right on the limit, falling to
   0 at the edge of the zone). That is what a challenge is for. GAME-DESIGN numbers.
   CHALLENGES: 3 a set; a right one is not used up (the tour's rule), and one more when a set reaches a tiebreak. */
(function (root) {
  const LINE = Object.freeze({ side: 0.05, base: 0.05, touch: 0.05 });
  const JUDGE = Object.freeze({ zone: 0.25, err: 0.02 });       // Ryan, Dec 21: at least 98 % of the calls are right, even on the paint's edge (was 0.4)
  const OUT_GAP = Object.freeze({ side: 0.08, base: 0.15 });        // a shot the dice call out lands at least this far past the limit
  const PER_SET = 3;
  const C = { L: 11.885, SGL: 4.115, SVC: 6.40 };
  const limX = C.SGL + LINE.side / 2 + LINE.touch, limY = C.L + LINE.base / 2 + LINE.touch, half = LINE.side / 2 + LINE.touch, limS = C.SVC + half;

  /* box: { side: -1 | 1 (which half in x), sy: -1 | 1 (which half in y) } */
  function edges(p, box) {
    if (!box) return [{ line: "sideline", at: { x: Math.sign(p.x || 1) * C.SGL }, m: limX - Math.abs(p.x) }, { line: "baseline", at: { y: Math.sign(p.y || 1) * C.L }, m: limY - Math.abs(p.y) }];
    return [{ line: "sideline", at: { x: box.side * C.SGL }, m: limX - p.x * box.side }, { line: "centre line", at: { x: 0 }, m: p.x * box.side + half },
            { line: "service line", at: { y: box.sy * C.SVC }, m: limS - p.y * box.sy }];
  }
  const nearest = (p, box) => edges(p, box).reduce((a, c) => (c.m < a.m ? c : a));
  const margin = (p, box = null) => nearest(p, box).m;
  const isIn = (p, box = null) => margin(p, box) >= 0;
  /* The judge's call: { truthIn, calledIn, m, line }. */
  function judge(p, box = null, rng = Math.random) {
    const e = nearest(p, box), truthIn = e.m >= 0, pe = JUDGE.err * Math.max(0, 1 - Math.abs(e.m) / JUDGE.zone);
    return { truthIn, calledIn: rng() < pe ? !truthIn : truthIn, m: e.m, line: e.line, at: e.at };
  }
  /* A rally shot the dice call OUT must look out: past the paint by OUT_GAP. Only the side it already misses on moves. */
  function clearOut(x, y) {
    const sx = Math.sign(x) || 1, sy = Math.sign(y) || 1, mx = limX + OUT_GAP.side, my = limY + OUT_GAP.base;
    const wide = Math.abs(x) > C.SGL, long = Math.abs(y) > C.L;
    if (wide) x = sx * Math.max(Math.abs(x), mx);
    if (long || !wide) y = sy * Math.max(Math.abs(y), my);
    return { x, y };
  }
  /* THE MARK the ball leaves (Ryan, Dec 13: "an oval shape, instead of a complete circle"): stretched along the flight, longer for a
     flat ball than for a dropping one. (ux, uy) = flight direction on the court (unit), line = the line it was judged on, fall = how
     steeply it came down (drop / distance: a serve ~0.15, a lob ~1). Its reach TOWARD THAT LINE is exactly LINE.touch, so the oval
     touches the paint exactly when the rule says in. Returns the half-length and half-width, m. MARK: GAME-DESIGN. */
  const MARK = Object.freeze({ flat: 1.9, steep: 1.35 });             // length / width
  function mark(ux, uy, line, fall = 0.2) {
    const q = MARK.flat + (MARK.steep - MARK.flat) * Math.min(1, Math.max(0, fall));
    const n = line === "baseline" || line === "service line" ? uy : ux;  // the part of the flight that runs straight at the line
    const w = LINE.touch / Math.sqrt(1 + (q * q - 1) * n * n);
    return { len: q * w, wid: w };
  }
  /* Can this call be contested, and by whom? rec = { hitter, recv, net, truthIn, calledIn, m }. The player the call hurt, when the
     ball was called out, or was called in and landed within 0.6 m of a line. */
  function contestable(rec) {
    if (!rec || rec.net) return null;
    if (!rec.calledIn) return rec.hitter;
    return rec.m < 0.6 ? rec.recv : null;
  }
  /* What happens after the replay.
     upheld: the call stands.
     "OUT" that was in: a clean winner (the receiver could not have reached it) gives the hitter the point, anything else is played
       again from the first serve.
     "IN" that was out: the receiver wins the point; a serve is a fault (first -> second serve, second -> double fault). */
  function resolve(rec) {
    if (rec.truthIn === rec.calledIn) return { ok: false, undo: false, award: null, no: null };
    if (rec.truthIn) return { ok: true, undo: rec.scored, award: rec.clean ? rec.hitter : null, no: 1 };
    if (rec.serveNo === 1) return { ok: true, undo: rec.scored, award: null, no: 2 };
    return { ok: true, undo: rec.scored, award: rec.recv, no: 1 };
  }
  root.LineCalls = { LINE, JUDGE, OUT_GAP, PER_SET, MARK, mark, edges, margin, isIn, judge, clearOut, contestable, resolve };
})(typeof window !== "undefined" ? window : globalThis);
