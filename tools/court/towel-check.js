/* Measures the towel break in the real match, near and far, at 60 Hz: await TowelCheck.run(ids, on) -> { "id near": [frames, fastest joint m/s, which, planted foot slide m/s, NaN, racket to ball kid m] }. on = false: the same pause without a towel, to compare. After tools/court/bench.js. */
window.TowelCheck = { async run(ids, on = true) { const out = {}, d0 = Body3D.draw, real = Towel.want; let cur = null;
  /* how close the racket comes to a waiting ball kid's middle, metres (his body is about 0.17 wide each way) */
  const gap = rk => { let m = 9; if (rk && rk.g) for (const k of ballKids().kids) if (k.state === "wait") for (let s = 0; s < 0.7; s += 0.07) if (rk.g.z + rk.u.z * s < 1.55) m = Math.min(m, Math.hypot(rk.g.x + rk.u.x * s - k.x, rk.g.y + rk.u.y * s - k.y)); return m; };
  Towel.want = () => on;
  Body3D.draw = function (c, cam, P, J, o) { if (cur) (cur[P.id] = cur[P.id] || []).push({ t: gameT, J: JSON.parse(JSON.stringify(J)), H: o.H, near: gap(o.rk) }); return d0.apply(this, arguments); };
  try { for (let n = 0; n < ids.length; n += 2) { const A = ids[n], B = ids[(n + 1) % ids.length]; for (const [a, b] of [[A, B], [B, A]]) {
    CourtBench.go(["hard", "clay", "grass"][n % 3], a, b); paused = true; for (let k = 0; k < 200 && !PLAYERS.every(P => body3dOn(P)); k++) await new Promise(r => setTimeout(r, 30));
    S.points = [(n / 2) % 4, 1]; rally = { shot: null }; cur = {}; endPoint(0, "TEST");
    for (let t = 0; t < 5.2; t += 1 / 60) { gameT += 1 / 60; runTimers(); if (rally) break; pos.forEach((p, i) => { p.moving = false; restStep(p, i); }); stepTowels(1 / 60); readyStep(1 / 60); ballKids().step(1 / 60); if (t > 1.0) { updateCamera(1 / 60); CourtBench.paint(); } }
    for (const [i, id] of [[0, a], [1, b]]) { const f = cur[id] || []; let top = 0, at = "", slide = 0, sAt = "", nan = 0;
      for (let k = 1; k < f.length; k++) { const q = f[k].J, p = f[k - 1].J, dt = f[k].t - f[k - 1].t; if (!(dt > 0.001 && dt < 0.05)) continue;
        for (const j of ["handR", "handL", "elbowR", "elbowL", "headTop", "kneeR", "kneeL", "ankleR", "ankleL", "pelvis"]) { const v = Math.hypot(q[j].x - p[j].x, q[j].y - p[j].y, q[j].z - p[j].z) / dt; if (!(v < 1e6)) nan++; if (v > top) { top = v; at = j + "@" + (f[k].t - f[0].t).toFixed(2); } }
        for (const s of ["R", "L"]) if (q["ankle" + s].z < 0.055 * f[k].H) { const v = Math.hypot(q["ankle" + s].x - p["ankle" + s].x, q["ankle" + s].y - p["ankle" + s].y) / dt; if (v > slide) { slide = v; sAt = (f[k].t - f[0].t).toFixed(2); } } }
      out[id + (i ? " far" : " near")] = [f.length, +top.toFixed(1), at, +slide.toFixed(2) + "@" + sAt, nan, +Math.min(...f.map(q => q.near)).toFixed(2)]; }
    cur = null; rally = null; nextServe = null; timers.length = 0; } } } finally { Towel.want = real; Body3D.draw = d0; } return out; } };
