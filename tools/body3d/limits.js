/* HUMAN LIMITS (Ryan, Dec 27: "identify all the hips and biological limitations of a human"): reads every joint angle out of the bodies the game
   really draws and counts what goes past src/body/human-limits.js. Load after bench.js (and sim.js for Limits.play) in a match on localhost.
     Limits.of(J, H)                         -> the angles of one drawn pose, in degrees
     Limits.over(angles)                     -> what no human can do in it: [[joint, angle, limit], ...]
     await Limits.slides(ids, dirs, surface) -> worst angle of each joint through a slide
     Limits.watch(on)                        -> counts every drawn pose of both players in Limits.seen, by move
   Angles: hip flex + forward, abd + away from the other leg, rot + knee turned out; knee 0 = straight; side = trunk bent sideways on the pelvis;
   twist = shoulders against hips; back = upper arm behind the plane of the chest. */
(() => {
  "use strict";
  const { of, LIM } = HumanLimits, D = 180 / Math.PI;       // the angles and the limits themselves live in src/body/human-limits.js
  const over = (a, slack = 0) => { const bad = []; const r2 = (k, v) => /^hip/.test(k) ? Math.round(v * 100) / 100 : Math.round(v); for (const k in a) { const n = k.replace(/[RL]$/, ""), l = LIM[n]; if (!l || !isFinite(a[k])) continue; if (a[k] < l[0] - slack) bad.push([k, r2(k, a[k]), l[0]]); if (a[k] > l[1] + slack) bad.push([k, r2(k, a[k]), l[1]]); } return bad; };
  const worst = fr => { const w = {}; for (const a of fr) for (const k in a) { const v = Math.round(a[k] * (/pelvisZ|^hip/.test(k) ? 100 : 1)) / (/pelvisZ|^hip/.test(k) ? 100 : 1); if (!w[k]) w[k] = [v, v]; w[k][0] = Math.min(w[k][0], v); w[k][1] = Math.max(w[k][1], v); } return w; };
  const slides = async (ids, dirs = [0, Math.PI], surface = "clay") => { const out = {}; for (const id of ids) for (const a of dirs) {
    await Bench.start(id, id === "sinner" ? "alcaraz" : "sinner", 1, surface); for (let k = 0; k < 900 && !(rally && !rally.serve && rally.shot && rally.shot.recv === 1); k++) Bench.step(1 / 60);
    const p = pos[0]; p.x = -1.5 * Math.cos(a); p.y = -12.5; for (let k = 0; k < 14; k++) { p.vx = 5 * Math.cos(a); p.vy = 5 * Math.sin(a); Bench.record(id, 0.001, 1 / 60); } p.vx = 5 * Math.cos(a); p.vy = 5 * Math.sin(a); slide(0);
    out[id + " " + Math.round(a * D)] = Bench.record(id, 0.75, 1 / 60).map(f => of(f.J, f.H)); } return out; };
  /* every drawn pose, sorted by move */
  let on = false; const seen = {}, d0 = Body3D.draw, name = i => { const p = pos[i]; return p.motion || (rally && rally.serve && rally.server === i && !rally.shot) ? "serve" : p.slideK > 0 ? "slide" : ((p.sc && p.sc.w > 0.5 && p.sc.kind && "hit " + p.sc.kind) || (RP_A[i] && RP_A[i].kind) || "?"); };
  Body3D.draw = (ctx, cam, P, J, o) => { if (on && (o.key === 0 || o.key === 1)) { const a = of(J, o.H), n = on === true ? name(o.key) : on(o.key), m = seen[n] || (seen[n] = { n: 0, bad: 0, by: {} }), b = over(a, 0).filter(([k, v, l]) => Math.abs(v - l) > (/^hip/.test(k) ? 0 : 3)); m.n++; if (b.length) m.bad++; for (const [k, v, l] of b) { const g = k.replace(/[RL]$/, "") + (l > 0 ? "+" : "-"), q = m.by[g] || (m.by[g] = { n: 0, max: 0, who: "" }); q.n++; if (Math.abs(v - l) > Math.abs(q.max)) { q.max = v - l; q.who = P.id + " " + v; } } } return d0(ctx, cam, P, J, o); };
  /* Limits.play(ids, secs, surface): the robot of sim.js plays, slides on wide balls and gets lobs to smash; every second step is drawn and measured */
  const play = async (ids = ROSTER.map(r => r.id), pts = 6, surface = "clay") => { const st0 = Bench.step; let n = 0; on = true; for (const k in seen) delete seen[k]; Limits.done = 0; Limits.err = [];
    Bench.step = dt => { const s = rally && rally.shot, p = pos[0]; if (s && s.hitter === 0 && !s.lim) { s.lim = 1; pos[1].planLob = Math.random() < 0.2; } if (s && s.recv === 0 && !s.isServe && !s.slid && s.t1 - s.t < 0.35 && Math.hypot(p.vx, p.vy) > 3) { s.slid = 1; if (Math.random() < 0.6) slide(0); } st0(dt); if (n++ % 2) Bench.paint(); };
    try { for (const id of ids) { try { await Sim.run(pts, id, id === "sinner" ? "alcaraz" : "sinner", surface); } catch (e) { Limits.err.push(id + " " + e.message); } Limits.done++; } } finally { Bench.step = st0; on = false; } return seen; };
  /* Limits.raw(ids, pts, surface): what the moves themselves still ask for, BEFORE HumanLimits.fit puts it right: { move: [pictures, share past a limit in %, joint: worst excess ...] }. Fix the move when a share is high */
  const raw = async (ids, pts = 2, surface = "clay") => { const f0 = HumanLimits.fit, by = {}; HumanLimits.fit = (J, H, st, ...a) => { delete J.arch; const i = LIMIT_ST.indexOf(st), k = i < 0 ? "?" : name(i), o = by[k] || (by[k] = { n: 0, bad: 0, j: {} }), v = over(of(J, H), 0).filter(([k, x, l]) => Math.abs(x - l) > (/^hip/.test(k) ? 0.05 : 5)); o.n++; if (v.length) o.bad++; for (const [k, x, l] of v) { const q = k.replace(/[RL]$/, "") + (l > 0 ? "+" : "-"), w = o.j[q] || (o.j[q] = [0, 0]); w[0]++; if (Math.abs(x - l) > Math.abs(w[1])) w[1] = Math.round((x - l) * 10) / 10; } return f0(J, H, st, ...a); };
    try { await play(ids, pts, surface); } finally { HumanLimits.fit = f0; } const out = {}; for (const k in by) if (by[k].bad) out[k] = [by[k].n, Math.round(100 * by[k].bad / by[k].n), Object.entries(by[k].j).sort((a, b) => b[1][0] - a[1][0]).slice(0, 7).map(([q, w]) => q + " " + w[0] + "x " + w[1]).join(", ")]; return out; };
  window.Limits = { raw, play, of, over, worst, slides, LIM, seen, watch: v => { on = v; if (v) for (const k in seen) delete seen[k]; } };
})();
