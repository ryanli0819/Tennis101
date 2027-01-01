/* Developer camera for the opening walk-in (not loaded by the game). In the console of the game page:
     load this file with a script tag, then   await Film.start("sinner", "alcaraz", { venue: "us-open", server: 0 });
     Film.sheet([0, 0.5, 1], 4)   -> the walk-in at those seconds, 4 pictures a row, over the page
     Film.measure()               -> plays it whole at 60 pictures a second: joint jumps, sliding feet and camera jumps, joints past a human's limit (human-limits.js), with their times
                                   and `cut`: how deep (cm) each part of a player's body is inside his racket, by shot (tools/body3d/racket-check.js)
   Every picture is the game's own frame: walkOn.step(1/60) and walkOn.draw, nothing re-made here. */
(() => {
  const F = window.Film = { DT: 1 / 60 }; let rec = null;
  const draw0 = Body3D.draw, cp = o => JSON.parse(JSON.stringify(o));
  Body3D.draw = function (g, cam, P, J, o) { if (rec) rec.push({ id: P.id, extra: !!P.costume, src: F.src, name: P.last || "", J: cp(J), H: o.H, P, o: { ...o, look: o.look && cp(o.look), rk: o.rk && { ...cp({ g: o.rk.g, u: o.rk.u, n: o.rk.n }), hand: o.rk.hand, at: o.rk.at, hand2: o.rk.hand2, at2: o.rk.at2, palm: o.rk.palm, pin: o.rk.pin && { hand: o.rk.pin.hand, ...cp({ p: o.rk.pin.p, dn: o.rk.pin.dn, pm: o.rk.pin.pm }) } } } }); const ok = F.blind ? true : draw0.apply(this, arguments); if (rec && F.check && o.rk && o.racket) rec[rec.length - 1].cut = RacketCheck.now(P, o.H, o.rk, o.bags); return ok; };
  F.start = async (me, opp, { venue = "us-open", server = 0 } = {}) => {
    window.requestAnimationFrame = () => 0; if (walking()) walkOn.skip();
    const V = LockerVenues.VENUES.find(v => v.id === venue); if (!V) throw new Error("Film: no venue " + venue + ", have " + LockerVenues.VENUES.map(v => v.id));
    startMatch({ bestOf: 3, tbTo: 7, surface: V.surface, venue, playerId: me, opponentId: opp, firstServer: server }); StartFlow.close(); if (window.HowTo) HowTo.first = () => {}; Sticky.show = () => false; F.t = 0;
    for (let k = 0; k < 200 && !PLAYERS.every(P => body3dOn(P)); k++) await new Promise(r => setTimeout(r, 40));
    if (window.SpriteWalk && SpriteWalk.portrait) for (let k = 0; k < 50 && !SpriteWalk.portrait(me); k++) await new Promise(r => setTimeout(r, 40));
    if (window.People && People.now) People.now(); };                                       // everyone's clothes cut now: in a film no real time goes by for it
  const dp = window.drawPlayer; window.drawPlayer = function (k, p) { const C = WalkOnScene.state(); F.src = ""; if (C && PLAYERS[k].extra) for (const n in C.bodies) if (C.bodies[n] === p) F.src = n; return dp.apply(this, arguments); };
  F.tick = () => { gameT += F.DT; walkOn.step(F.DT); F.t = walking() ? walkOn.time() : F.t + F.DT; if (walking()) walkOn.draw(ctx, canvas.width, canvas.height); else { runTimers(); readyStep(F.DT); updateCamera(F.DT); lastDraw = 0; frame(performance.now()); } };
  F.sheet = (times, cols = 4, W = 0) => {
    let c = document.getElementById("film"); if (!c) { c = document.createElement("canvas"); c.id = "film"; c.style.cssText = "position:fixed;left:0;top:0;z-index:99999;background:#000"; document.body.append(c); }
    const rows = Math.ceil(times.length / cols); W = W || Math.floor(innerWidth / cols); const H = Math.round(W * canvas.height / canvas.width);
    const K = F.scale || 1; c.width = cols * W * K; c.height = rows * H * K; c.style.width = cols * W + "px"; const g = c.getContext("2d"); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    times.forEach((t, i) => { while (F.t < t - 1e-6) F.tick();
      const x = i % cols * W * K, y = Math.floor(i / cols) * H * K; g.drawImage(canvas, x, y, W * K, H * K); g.fillStyle = "#000b"; g.fillRect(x, y, 86 * K, 18 * K); g.fillStyle = "#fff"; g.font = 13 * K + "px monospace"; g.fillText(F.t.toFixed(2) + " " + (walking() ? WalkOnScene.shotAt(F.t) : "game"), x + 4 * K, y + 14 * K); });
    return [cols * W, rows * H]; };
  F.job = async j => {                                    // what tools/walkon/film.py asks for
    if (j.measure) { F.check = true; RacketCheck.on(); }
    await F.start(j.me, j.opp, { venue: j.venue, server: j.server }); const info = { me: j.me, opp: j.opp, venue: j.venue };
    if (j.measure) { info.measure = F.measure(j.until); if (j.times.length) await F.start(j.me, j.opp, { venue: j.venue, server: j.server }); }
    if (j.time) { info.ms = F.time(j.time); await F.start(j.me, j.opp, { venue: j.venue, server: j.server }); info.msPainted = F.time(j.time, 1); if (j.times.length) await F.start(j.me, j.opp, { venue: j.venue, server: j.server }); }
    if (!j.times.length) return { info };
    if (j.body) { const canvas = F.bodies(j.body, j.times, j.views, j.cell); return { info, canvas }; }
    F.sheet(j.times, j.cols, j.cell); const canvas = document.getElementById("film"); info.sheet = [canvas.width, canvas.height]; return { info, canvas }; };
  /* one body from close by, turned round: who = "you" | "opp" | an extra's name in WalkOnScene.state().ex; every picture is a pose the walk-in really drew */
  F.bodies = (who, times, views, cell) => {
    const S = cell, c = document.createElement("canvas"); c.id = "film"; c.width = times.length * S; c.height = views.length * S * 1.4; document.body.append(c); const g = c.getContext("2d"); g.fillStyle = "#4b78a6"; g.fillRect(0, 0, c.width, c.height);
    const want = r => who === "you" ? r.id === PLAYERS[0].id && !r.extra : who === "opp" ? r.id === PLAYERS[1].id && !r.extra : r.extra && r.src === who;
    times.forEach((t, i) => { while (F.t < t - 1e-6) F.tick(); rec = []; walkOn.draw(ctx, canvas.width, canvas.height); const f = rec.find(want); rec = null; if (!f) { g.fillStyle = "#fff"; g.fillText("not drawn at " + t, i * S + 8, 20); return; }
      views.forEach((v, r) => { const a = v * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), o = f.J.pelvis, rot = p => ({ ...p, x: (p.x - o.x) * ca - (p.y - o.y) * sa, y: (p.x - o.x) * sa + (p.y - o.y) * ca, z: p.z }), dir = p => ({ ...p, x: p.x * ca - p.y * sa, y: p.x * sa + p.y * ca, z: p.z });
        const J = {}; for (const k in f.J) J[k] = f.J[k] && f.J[k].x != null ? (/^(aim|palm)/.test(k) ? dir : rot)(f.J[k]) : f.J[k]; const D = 7, lk = f.o.look && dir(f.o.look), cam = { x: 0, back: D, h: 1.2, F: D * S / 1.75, HZ: S * 0.62, BW: S, BH: S * 1.4, AS: 1 };
        const k2 = f.o.rk && { ...f.o.rk, g: rot(f.o.rk.g), u: dir(f.o.rk.u), n: dir(f.o.rk.n), pin: f.o.rk.pin && { hand: f.o.rk.pin.hand, p: rot(f.o.rk.pin.p), dn: dir(f.o.rk.pin.dn), pm: dir(f.o.rk.pin.pm) } }; g.save(); g.translate(i * S, r * S * 1.4); g.beginPath(); g.rect(0, 0, S, S * 1.4); g.clip();
        draw0(g, cam, f.P, J, { ...f.o, look: lk, rk: k2, under: null, key: null });
        g.fillStyle = "#fff"; g.font = "12px monospace"; if (!r) g.fillText(F.t.toFixed(2), 6, 14); if (!i) g.fillText(v + " deg", 6, S * 1.4 - 8); g.restore(); }); });
    return c; };
  F.hide = () => { const c = document.getElementById("film"); if (c) c.remove(); };
  /* what a frame costs: ms to draw it, per shot [mean, worst of the frames after the first]. flush = 1 also waits until the picture is really painted (one pixel is read back) */
  F.time = (until = 99, flush = 0) => {
    const ms = {}, draw = walkOn.draw; walkOn.draw = (...a) => { const t0 = performance.now(); draw.apply(walkOn, a); if (flush) ctx.getImageData(0, 0, 1, 1); const s = WalkOnScene.shotAt(F.t); (ms[s] || (ms[s] = [])).push(performance.now() - t0); };
    while (walking() && F.t < until) F.tick(); walkOn.draw = draw;
    for (const s in ms) { const m = ms[s].slice(1), q = m.slice().sort((x, y) => x - y); ms[s] = { first: +ms[s][0].toFixed(1), mean: +(m.reduce((x, y) => x + y, 0) / m.length).toFixed(2), median: +q[q.length >> 1].toFixed(2), worst: +q[q.length - 1].toFixed(1) }; } return ms; };
  F.measure = (until = 99) => {
    const out = { jumps: {}, slide: {}, limits: {}, cut: {}, cam: [], frames: 0 }, prev = {}; let pc = null; F.blind = true;      // it measures the poses: the bodies need not be painted
    while (walking() && F.t < until) { rec = []; F.tick(); if (!walking()) break; const shot = WalkOnScene.shotAt(F.t), seen = {}; out.frames++;
      const cam = { x: CAM_X, back: CAM_BACK, h: CAM_H, F: window.F0, shot }; if (pc && pc.shot === shot) { const d = Math.hypot(cam.x - pc.x, cam.back - pc.back, cam.h - pc.h); if (d > 0.4) out.cam.push([+F.t.toFixed(2), shot, +d.toFixed(2)]); } pc = cam;
      for (const r of rec) { const n = seen[r.id + r.name] = (seen[r.id + r.name] || 0) + 1, k = (r.extra ? "x:" : "") + r.id + r.name + n, a = prev[k];
        if (a && a.shot === shot) for (const j in r.J) if (!/^(aim|palm|curl|grip)/.test(j) && r.J[j] && r.J[j].x != null && a.J[j]) { const A = r.J[j], B = a.J[j], v = Math.hypot(A.x - r.J.pelvis.x - B.x + a.J.pelvis.x, A.y - r.J.pelvis.y - B.y + a.J.pelvis.y, A.z - r.J.pelvis.z - B.z + a.J.pelvis.z) / F.DT;
          if (v > 9) { const q = out.jumps[k] || (out.jumps[k] = []); if (!q.length || q[q.length - 1][0] !== +F.t.toFixed(2)) q.push([+F.t.toFixed(2), shot, j, +v.toFixed(1)]); }
          const sd = /^ankle/.test(j) && j.slice(-1), T = sd && r.J["toe" + sd], T0 = sd && a.J["toe" + sd];      // a foot flat on the ground may not move
          if (T && T0 && Math.max(A.z, B.z) < 0.0462 * r.H && Math.max(T.z, T0.z) < 0.0462 * r.H) { const s = Math.hypot(A.x - B.x, A.y - B.y) / F.DT; if (s > 0.12) { const q = out.slide[k] || (out.slide[k] = {}); const e = q[shot] || (q[shot] = { n: 0, max: 0 }); e.n++; e.max = Math.max(e.max, +s.toFixed(2)); } } }
        if (window.HumanLimits) { const an = HumanLimits.of(r.J, r.H); for (const j in an) { const l = HumanLimits.LIM[j.replace(/[RL]$/, "")]; if (!l || !isFinite(an[j])) continue; const tol = /^hip/.test(j) ? 0.02 : 3, by = an[j] < l[0] ? l[0] - an[j] : an[j] > l[1] ? an[j] - l[1] : 0; if (by > tol) { const q = out.limits[k] || (out.limits[k] = {}), e = q[shot + " " + j] || (q[shot + " " + j] = { n: 0, by: 0 }); e.n++; e.by = Math.max(e.by, +by.toFixed(2)); } } }
        for (const p in r.cut) if (r.cut[p] > 0.3) { const q = out.cut[k] || (out.cut[k] = {}), e = q[shot + " " + p] || (q[shot + " " + p] = { n: 0, cm: 0, t: 0 }); e.n++; if (r.cut[p] > e.cm) { e.cm = r.cut[p]; e.t = +F.t.toFixed(2); } }
        prev[k] = { J: r.J, shot }; } rec = null; }
    rec = null; F.blind = false; return out; };
})();
