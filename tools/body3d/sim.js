/* Sim.run(points, me, opp, surface): a robot runs your pro to every ball (0.2 s reaction) and the game plays itself without drawing. Console only,
   after tools/body3d/bench.js. Use it to compare two versions: who wins, rally length, how each kind of shot is met. */
const simBreath = (() => { let last = 0; const ch = new MessageChannel(); let go = null; ch.port1.onmessage = () => go && go(); return async () => { if (performance.now() - last < 2000) return; await new Promise(r => { go = r; ch.port2.postMessage(0); }); last = performance.now(); }; })();   // lets the page answer while a long run goes on; every 2 s of work only, because one breath costs about 0.17 s in a hidden pane
window.Sim = { run: async (points = 150, me = "sinner", opp = "alcaraz", surface = "hard") => {
  await Bench.start(me, opp, 0, surface); if (window.HowTo) HowTo.close(); if (window.Sticky) Sticky.show = () => false;
  const kinds = {}, his = {}, rallies = []; let cur = []; const o = { points: 0, won: 0, hits: 0, kinds, errors: 0 }, K = k => kinds[k] = kinds[k] || { n: 0, back0: 0, n0: 0, back1: 0, n1: 0, z: 0, zn: 0, t2: 0 };
  let was = null, seenAt = 0, stick = [0, 0]; const ui0 = userInput, ep0 = endPoint; window.userInput = () => stick;
  window.endPoint = function (w) { o.points++; if (w === 0) o.won++; return ep0.apply(this, arguments); };
  const kind = sh => sh.isServe ? "serve-" + ((sh.serve || {}).kind || "") : sh.type !== "drive" ? sh.type : sh.power ? "power" : sh.flat > 0.6 ? "flat" : "drive";
  try { for (let t = 0; o.points < points && t < 12000; t += 1 / 60) { await simBreath();
    const sh = rally && rally.shot;
    if (sh !== was) {
      if (was && sh && !was.out && !(was.serve && was.serve.fault)) { const k = K(kind(was)); k[was.recv ? "back1" : "back0"]++; if (was.t > was.t1) { k.z += sh.from.z; k.zn++; } }
      if (sh) { const good = !sh.out && !(sh.serve && (sh.serve.fault || sh.serve.let)); if (good) { const k = K(kind(sh)); k.n++; k[sh.recv ? "n1" : "n0"]++; k.t2 += sh.t2; } o.hits++; seenAt = clock; if (sh.hitter === 1 && !sh.isServe) { const m = sh.type === "smash" || sh.volley || sh.power || sh.type === "lob" ? (sh.volley ? "volley" : sh.power ? "power" : sh.type) : sh.mix || sh.type; his[m] = (his[m] || 0) + 1; cur.push(m); } if (sh.isServe && cur.length) { rallies.push(cur); cur = []; } }
      was = sh; }
    stick = [0, 0];
    if (sh && sh.recv === 0 && clock - seenAt > 0.2) { const p = pos[0], dx = sh.end.x - handSign(PLAYERS[0]) * 0.6 - p.x, dy = sh.end.y - p.y, d = Math.hypot(dx, dy); if (d > 0.15) stick = [dx / d, dy / d]; }
    else if (sh && sh.recv === 1) { const p = pos[0], dx = -p.x, dy = -12.6 - p.y, d = Math.hypot(dx, dy); if (d > 0.3) stick = [dx / d, dy / d]; }
    try { Bench.step(1 / 60); } catch (e) { if (o.errors++ < 1) o.err = String(e.stack).slice(0, 300); if (o.errors > 20) break; }
    if (S.over) { await Bench.start(me, opp, 0, surface); was = null; if (window.HowTo) HowTo.close(); } } }
  finally { window.userInput = ui0; window.endPoint = ep0; }
  const pc = (a, b) => b ? Math.round(100 * a / b) + "%" : "-", out = { points: o.points, youWin: pc(o.won, o.points), hitsPerPoint: +(o.hits / o.points).toFixed(1), errors: o.errors, err: o.err };
  const long = rallies.filter(a => a.length >= 4), sl = a => a.some(m => m === "slice" || m === "drop"); out.his = his; out.longRallies = long.length; out.withSlice = long.filter(sl).length; out.twoSlicesInARow = rallies.filter(a => a.some((m, i) => i && sl([m]) && sl([a[i - 1]]))).length;
  for (const k in kinds) { const q = kinds[k]; out[k] = `n ${q.n} | you return ${pc(q.back0, q.n0)} | he returns ${pc(q.back1, q.n1)} | met at ${(q.z / (q.zn || 1)).toFixed(2)} m | t2 ${(q.t2 / q.n).toFixed(2)}`; }
  return out; } };
/* Sim.volleys(n, me, opp, surface): the robot comes to the net and volleys. For each side: how many volleys, how the swing was timed (tau at
   contact: 0 = right on the ball), where the ball landed, how fast, in or out, what came back, and clean = never touched. */
Sim.volleys = async (n = 40, me = "djokovic", opp = "alcaraz", surface = "grass", stayBack = false) => {   // stayBack: you stay at the baseline and slice every third ball short, so the computer comes in
  await Bench.start(me, opp, 1, surface); if (window.HowTo) HowTo.close(); if (window.Sticky) Sticky.show = () => false;
  const out = [{}, {}].map(() => ({ n: 0, tau: [], kind: {}, depth: [], ms: [], t: [], inn: 0, back: 0, netClear: [], step: [] })), ui0 = userInput, hb0 = hitBall; let stick = [0, 0], errors = 0, err = null, open = null;
  window.userInput = () => stick;
  window.hitBall = function (i, sv, volley, smash) {
    const sc = pos[i].sc, tau = sc && sc.tau, k = sc && sc.kind; if (open && !sv) { out[open.i].back++; } open = null;
    const r = hb0.apply(this, arguments), sh = rally && rally.shot;
    if (volley && !smash && sh && sh.volley) { const o = out[i]; o.n++; o.tau.push(tau ?? 9); o.kind[k] = (o.kind[k] || 0) + 1; o.ms.push(sh.speed); o.t.push(sh.t1); if (!sh.out) { o.inn++; o.depth.push(Math.abs(sh.bounce.y)); open = { i }; const un = sh.from.y / (sh.from.y - sh.bounce.y); o.netClear.push(flightZ(sh, un)); } o.step.push(Math.hypot(pos[i].vx, pos[i].vy)); }
    return r; };
  try { for (let t = 0; out[0].n + out[1].n < n && t < 6000; t += 1 / 60) { await simBreath();
    const sh = rally && rally.shot, p = pos[0]; stick = [0, 0]; let g = null;
    if (sh && sh.recv === 0) { const vs = !stayBack && Math.abs(p.y) < 9 ? Volley.spot(sh, p, volleyRule(0)) : null; g = vs || { x: sh.end.x - handSign(PLAYERS[0]) * 0.6, y: sh.end.y };
      const vm = vs && volleyMeet(sh, 0); if (vm && vm.t < Volley.V.stepIn.t) g = { x: p.x, y: -Math.max(Volley.V.stepIn.min, Math.abs(p.y) - Volley.V.stepIn.by) }; }   // the last moment he steps in, like the computer
    else if (sh) g = { x: 0, y: stayBack ? -12.6 : -3.6 };
    if (stayBack && sh && sh.recv === 0 && !sh.isServe && !sh.sl) { sh.sl = 1; if (Math.random() < 0.33) setSliceArmed(true); }
    if (g) { const dx = g.x - p.x, dy = g.y - p.y, d = Math.hypot(dx, dy); if (d > 0.2) stick = [dx / d, dy / d]; }
    try { Bench.step(1 / 60); if (rally && rally.shot) { strokeFK(0, pos[0]); strokeFK(1, pos[1]); } } catch (e) { if (!errors++) err = String(e.stack).slice(0, 300); if (errors > 20) break; }
    if (S.over) await Bench.start(me, opp, 1, surface); } }
  finally { window.userInput = ui0; window.hitBall = hb0; }
  const m = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null, q = (a, p) => a.length ? +[...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(3) : null;
  return { errors, err, ...Object.fromEntries(out.map((o, i) => [i ? "computer" : "you", { n: o.n, in: o.inn, back: o.back, clean: o.inn ? Math.round(100 * (1 - o.back / o.inn)) + "%" : "-", kind: o.kind, tau: [q(o.tau, 0.05), q(o.tau, 0.5), q(o.tau, 0.95)], depth: [q(o.depth, 0.05), m(o.depth), q(o.depth, 0.95)], ms: m(o.ms), t: m(o.t), overNet: q(o.netClear, 0), moving: m(o.step) }])) };
};
