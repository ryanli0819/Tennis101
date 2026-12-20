/* Sim.run(points, me, opp, surface): a robot runs your pro to every ball (0.2 s reaction) and the game plays itself without drawing. Console only,
   after tools/body3d/bench.js. Use it to compare two versions: who wins, rally length, how each kind of shot is met. */
window.Sim = { run: async (points = 150, me = "sinner", opp = "alcaraz", surface = "hard") => {
  await Bench.start(me, opp, 0, surface); if (window.HowTo) HowTo.close(); if (window.Sticky) Sticky.show = () => false;
  const kinds = {}, o = { points: 0, won: 0, hits: 0, kinds, errors: 0 }, K = k => kinds[k] = kinds[k] || { n: 0, back0: 0, n0: 0, back1: 0, n1: 0, z: 0, zn: 0, t2: 0 };
  let was = null, seenAt = 0, stick = [0, 0]; const ui0 = userInput, ep0 = endPoint; window.userInput = () => stick;
  window.endPoint = function (w) { o.points++; if (w === 0) o.won++; return ep0.apply(this, arguments); };
  const kind = sh => sh.isServe ? "serve-" + ((sh.serve || {}).kind || "") : sh.type !== "drive" ? sh.type : sh.power ? "power" : sh.flat > 0.6 ? "flat" : "drive";
  try { for (let t = 0; o.points < points && t < 12000; t += 1 / 60) {
    const sh = rally && rally.shot;
    if (sh !== was) {
      if (was && sh && !was.out && !(was.serve && was.serve.fault)) { const k = K(kind(was)); k[was.recv ? "back1" : "back0"]++; if (was.t > was.t1) { k.z += sh.from.z; k.zn++; } }
      if (sh) { const good = !sh.out && !(sh.serve && (sh.serve.fault || sh.serve.let)); if (good) { const k = K(kind(sh)); k.n++; k[sh.recv ? "n1" : "n0"]++; k.t2 += sh.t2; } o.hits++; seenAt = clock; }
      was = sh; }
    stick = [0, 0];
    if (sh && sh.recv === 0 && clock - seenAt > 0.2) { const p = pos[0], dx = sh.end.x - handSign(PLAYERS[0]) * 0.6 - p.x, dy = sh.end.y - p.y, d = Math.hypot(dx, dy); if (d > 0.15) stick = [dx / d, dy / d]; }
    else if (sh && sh.recv === 1) { const p = pos[0], dx = -p.x, dy = -12.6 - p.y, d = Math.hypot(dx, dy); if (d > 0.3) stick = [dx / d, dy / d]; }
    try { Bench.step(1 / 60); } catch (e) { if (o.errors++ < 1) o.err = String(e.stack).slice(0, 300); if (o.errors > 20) break; }
    if (S.over) { await Bench.start(me, opp, 0, surface); was = null; if (window.HowTo) HowTo.close(); } } }
  finally { window.userInput = ui0; window.endPoint = ep0; }
  const pc = (a, b) => b ? Math.round(100 * a / b) + "%" : "-", out = { points: o.points, youWin: pc(o.won, o.points), hitsPerPoint: +(o.hits / o.points).toFixed(1), errors: o.errors, err: o.err };
  for (const k in kinds) { const q = kinds[k]; out[k] = `n ${q.n} | you return ${pc(q.back0, q.n0)} | he returns ${pc(q.back1, q.n1)} | met at ${(q.z / (q.zn || 1)).toFixed(2)} m | t2 ${(q.t2 / q.n).toFixed(2)}`; }
  return out; } };
