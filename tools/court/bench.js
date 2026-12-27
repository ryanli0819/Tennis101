/* COURT BENCH: paste into the console of a match on localhost (no build step). It sets a moment up and freezes it, so the court, the particles,
   the blur and the grade can be looked at and measured.
     CourtBench.go(surface, me, opp)       a match without the walk-on, effects held on
     CourtBench.slide(ago)                 you slide to the right; the clock stops `ago` s later
     CourtBench.bounce(x, y, kmh, ago)     a ball lands there
     CourtBench.net(x, z, ago)             a ball hits the net
     CourtBench.cam(back, h, x, hz)        hold the camera there (no arguments: let it go)
     CourtBench.play(want, sec, hz)        play on by itself until want(shot) is true, then freeze: e.g. s => s && s.hitter === 0 && s.t > 0.05
     CourtBench.run()                      unfreeze
     CourtBench.speed(n)                   mean time of one whole picture, ms, the graphics chip included, effects on and off
     CourtBench.contrast()                 the ball against the court it flies over (WCAG ratio, 3 is the floor), from the pixels on screen */
window.CourtBench = (() => {
  const step = (dt, f) => { gameT += dt; f && f(dt); stepEffects(dt); }, VEN = { hard: "us-open", clay: "roland-garros", grass: "wimbledon" };
  const orig = updateCamera; let held = null;
  function go(surface, me = "sinner", opp = "alcaraz") {
    document.querySelectorAll(".sf").forEach(e => (e.hidden = true)); try { StartFlow.close(); } catch (e) { /* not open */ }
    startMatch({ bestOf: 3, tbTo: 7, surface, venue: VEN[surface], playerId: me, firstServer: 0, opponentId: opp }); if (walkOn.active()) walkOn.skip(); HowTo.close(); fpsTier = 60; fpsDrop = -1e9; newQuality = true; paused = false; cancelServe();
  }
  function slide(ago = 0.12, i = 0, to = 1) {
    const p = pos[i]; cancelServe(); rally = null; p.vx = 5 * to; p.vy = 0; const v0 = 2 * SLIDE.dist[cfg.surface] / SLIDE.dur; p.x = -1.5 * to; p.slideV = { x: v0 * to, y: 0 }; p.slide = SLIDE.dur;
    for (let t = 0; t < SLIDE.dur + ago; t += 1 / 60) step(1 / 60, dt => moveBody(i, 0, 0, dt)); paused = true;
  }
  function bounce(x = 1, y = -8, kmh = 110, ago = 0.12) {
    const sh = { from: { x: 0, y: 11, z: 1 }, bounce: { x, y }, speed: kmh / 3.6, t: 0, t1: 1, hitter: 1, arc: 2 }; rally = null; const w = () => ({ t: gameT, dt: 1 / 60, surface: cfg.surface, su: SURF(), shot: sh, pos, kg: [PLAYERS[0].weightKg, PLAYERS[1].weightKg], calm: false });
    Particles.watch(w()); sh.t = 1; gameT += 1 / 60; Particles.watch(w()); gameT += ago; paused = true;
  }
  function net(x = 1, z = 0.6, ago = 0.15) { Court3D.ripple(x, z, 1, gameT); gameT += ago; paused = true; }
  function cam(back, h, x, hz) { held = back == null ? null : { back, h, x, hz }; updateCamera = held ? () => {} : orig; if (held) { CAM_BACK = back; CAM_H = h; CAM_X = x; HZ = hz * BH; } }
  /* One picture at time `now`, without starting another chain of pictures (frame() asks for the next one itself). */
  function paint(now = performance.now()) { const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; lastDraw = 0; try { frame(now); } finally { window.requestAnimationFrame = raf; } }
  /* Play on by itself, faster than real time, until want(shot) says stop (then it is frozen) or `sec` game seconds have passed. You run to every ball. */
  function play(want = () => false, sec = 60, hz = 60) {
    let now = Math.max(last, performance.now()); const end = gameT + sec; paused = false; if (!rally && !nextServe) queueServe(0.5, 1);
    while (gameT < end) {
      now += 1000 / hz; const sh = rally && rally.shot;
      if (sh && !sh.isServe && sh.recv === 0) { const p = pos[0], tx = sh.end.x - 0.6, ty = sh.end.y, d = Math.hypot(tx - p.x, ty - p.y); if (d > 0.1) { const k = Math.min(1, 7 / hz / d); p.vx = (tx - p.x) * k * hz; p.vy = (ty - p.y) * k * hz; p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; } }
      paint(now); if (want(rally && rally.shot)) { paused = true; paint(now); last = performance.now(); return +gameT.toFixed(2); }
    }
    paused = true; last = performance.now(); return "not seen";
  }
  const px1 = document.createElement("canvas"); px1.width = px1.height = 1;
  function speed(n = 40) {
    const g = px1.getContext("2d", { willReadFrequently: false }), out = {}, want = FX.want, draw = () => { lastDraw = 0; floorLayer.key = netLayer.key = ""; frame(performance.now()); g.drawImage(canvas, 0, 0, 1, 1); g.getImageData(0, 0, 1, 1); };   // reading one pixel back waits for the chip
    for (const on of [true, false, true, false]) { FX.want = on; FX.slow = false; for (let i = 0; i < 6; i++) draw(); const t = performance.now(); for (let i = 0; i < n; i++) draw(); (out[on ? "on" : "off"] ||= []).push(+((performance.now() - t) / n).toFixed(2)); }
    FX.want = want; return { ...out, picture: canvas.width + " x " + canvas.height };
  }
  const L = c => { const f = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  function contrast() {                                     // median and brightest 5 % of the court's pixels, against the ball's middle
    const at = [[0, -4], [2.5, -8], [-2.5, -9], [0, -11.5], [1.5, 4], [-2, 8], [0, 11]], keep = ball, was = paused, out = []; paused = true;
    for (const [x, y] of at) {
      ball = null; paint(); const p = proj(x, y), k = canvas.width / BW, r = Math.max(4, p.s * 0.22) * k, d = ctx.getImageData(p.x * k - r, p.y * k - r / 2, 2 * r, r).data, ls = []; for (let i = 0; i < d.length; i += 4) ls.push(L([d[i], d[i + 1], d[i + 2]])); ls.sort((a, c) => a - c);
      ball = { x, y, z: 0.05 }; paint(); const b0 = proj(x, y, 0.05), e = ctx.getImageData(Math.round(b0.x * k), Math.round(b0.y * k), 1, 1).data, lb = L([e[0], e[1], e[2]]), ra = v => +((lb + 0.05) / (v + 0.05)).toFixed(2);
      out.push({ at: `${x}, ${y}`, median: ra(ls[ls.length >> 1]), worst: ra(ls[Math.floor(ls.length * 0.95)]) });
    }
    ball = keep; paused = was; return out;
  }
  return { go, slide, bounce, net, cam, run() { last = performance.now(); paused = false; }, play, paint, speed, contrast };
})();
