/* Two copies of the game play each other online, on one page and faster than real time. It finds what one device alone can't show: a shot the
   referee refuses, two scores that drift apart, an error on one side only.
   Open a page of this server without a content policy (http://127.0.0.1:8101/tools/), load this file with a script tag, then
     await Duel.start("djokovic", "shelton", "grass", 0.12)     // his pro, her pro, court, seconds a message takes
     Duel.run(60).then(r => window.R = r)                        // points; read R (or Duel.report()) later, call it again to go on; Duel.stop() cleans up
   A robot moves both pros with the normal keys: it runs to every ball and comes to the net on every other point. Nothing is sent anywhere. */
window.Duel = (() => {
  let W = [], now = 0, queue = [], log = null, saved = null;
  const breath = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });   // a hidden page slows setTimeout to once a second
  const inside = `(() => {
    let t = 0; performance.now = () => t; window.requestAnimationFrame = () => 0; HowTo.close(); Sticky.show = () => false;
    const D = window.DUEL = { fouls: [], errors: [], points: [], kinds: {}, shots: 0, net: 0, was: null, seen: 0, stick: [0, 0], rush: false };
    window.userInput = () => D.stick;
    const foul = netFoul; window.netFoul = why => { const s = rally && rally.shot; D.fouls.push(why + " | on my side: " + JSON.stringify(s && { hitter: s.hitter, type: s.type, volley: s.volley, out: s.out, netZ: s.netZ })); foul(why); };
    const end = endPoint; window.endPoint = function (w, call) { D.points.push(w + " " + call); D.rush = !D.rush; return end.apply(this, arguments); };
    D.start = (me, opp, first, surface, conn) => { const v = WalkOnData.venueFor(surface)[0]; startMatch({ bestOf: 5, tbTo: 7, surface, venue: v, playerId: me, opponentId: opp, firstServer: String(first), mode: "net", net: { conn } }); };
    D.step = dt => { t += dt * 1000; try {
      const sh = rally && rally.shot, p = pos[0];
      if (sh && sh !== D.was) { D.seen = clock; if (sh.hitter === 0) { D.shots++; const k = sh.isServe ? "serve" : sh.tween ? "tweener" : sh.volley ? "volley" : sh.type + (sh.power ? " power" : ""); D.kinds[k] = (D.kinds[k] || 0) + 1; if (sh.netZ != null) D.net++; } } D.was = sh; D.stick = [0, 0];
      const go = (x, y, near) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > near) D.stick = [dx / d, dy / d]; };
      const tw = sh && sh.recv === 0 && tweenSpot(0, sh, true);   // a lob that goes over it: the robot takes it as a tweener, sometimes badly timed
      if (tw && clock - D.seen > 0.25 && (p.twOn || (Tweener.open(sh, p, -1, tw) && (sh.twTry = sh.twTry ?? Math.random()) < 0.8))) { const left = tw.t - sh.t; if (!p.twOn) tweenPress(); else if (left < 0.2 + sh.twTry * 0.5 && !sh.twAgain) { sh.twAgain = true; tweenPress(); } go(tw.x, tw.y + Tweener.T.stand, 0.1); }
      else if (sh && sh.recv === 0 && clock - D.seen > 0.2) { const early = D.rush && !sh.isServe && p.y > -7; const at = early ? { x: sh.from.x + (sh.bounce.x - sh.from.x) * 0.8, y: p.y } : sh.end; go(at.x - handSign(PLAYERS[0]) * 0.6, at.y, 0.15); }
      else if (sh && sh.recv === 1) go(0, D.rush ? -3 : -12.6, 0.3);
      const coming = (nextServe && nextServe.ready && !rally) || (rally && (rally.serve || (rally.shot && rally.shot.isServe)));
      pos.forEach((q, i) => { q.receiving = !!coming && i !== S.server && !S.over; restStep(q, i); faceStep(q, i); });
      if (!paused) { gameT += dt; runTimers(); if (rally) { clock += dt; stepRally(dt); trackBall(dt); } else { pos.forEach(q => { q.moving = false; }); stepTowels(dt); readyStep(dt); } ballKids().step(dt); if (NETPLAY.on) netTick(dt); updateCamera(dt); stepSweat(dt); }
    } catch (e) { if (D.errors.length < 5) D.errors.push(String(e.stack).slice(0, 300)); } };
    D.score = turn => { const f = a => turn ? [a[1], a[0]] : [...a]; return JSON.stringify([S.sets.map(s => f(s.g)), f(S.games), f(S.points), S.tb, turn ? 1 - S.server : S.server]); };
    D.state = () => ({ on: NETPLAY.on, rally: !!rally, towel: pos.some(q => q.towel), over: S.over });
  })();`;
  async function frame(k) {
    const f = document.createElement("iframe"); f.style.cssText = "width:49%;height:420px;border:0"; f.src = "/index.html?duel=" + k; document.body.append(f); await new Promise(r => f.onload = r); await new Promise(r => setTimeout(r, 400));
    const s = f.contentDocument.createElement("script"); s.textContent = inside; f.contentDocument.head.append(s); f.contentDocument.querySelectorAll(".sf, #startFlow").forEach(x => x.remove()); return f.contentWindow;
  }
  async function start(a = "djokovic", b = "alcaraz", surface = "grass", delay = 0.06) {
    saved = saved || Object.entries(localStorage); document.querySelectorAll("iframe").forEach(f => f.remove()); now = 0; queue = []; log = { apart: 0, towels: 0, sample: null };
    W = [await frame(0), await frame(1)];
    const conns = [0, 1].map(i => ({ rtt: delay * 2, onmessage: null, onclose: null, send(m) { queue.push([now + delay, 1 - i, JSON.stringify(m)]); }, close() {} }));
    W[0].DUEL.start(a, b, 0, surface, conns[0]); W[1].DUEL.start(b, a, 1, surface, conns[1]); Duel.conns = conns; return "ready";
  }
  async function run(points = 40, ms = 240000) {
    const t0 = performance.now(), from = W[0].DUEL.points.length; let calm = 0;
    while (W[0].DUEL.points.length < from + points && performance.now() - t0 < ms && W.every(w => w.DUEL.state().on && !w.DUEL.state().over)) {
      for (let k = 0; k < 120; k++) {
        now += 1 / 60; W.forEach(w => w.DUEL.step(1 / 60));
        while (queue.length && queue[0][0] <= now) { const [, to, m] = queue.shift(), c = Duel.conns[to]; if (c.onmessage) c.onmessage(JSON.parse(m)); }
        const A = W[0].DUEL.state(), B = W[1].DUEL.state(); if (A.towel || B.towel) log.towels++;
        calm = A.rally || B.rally ? 0 : calm + 1; if (calm === 60) { const x = W[0].DUEL.score(false), y = W[1].DUEL.score(true); if (x !== y) { log.apart++; log.sample = log.sample || [x, y]; } }
      }
      await breath();
    }
    return report();
  }
  const report = () => ({ points: W[0].DUEL.points.length, simulated: Math.round(now) + " s", scoresApart: log.apart, sample: log.sample, towelsOnline: log.towels, score: W[0].DUEL.score(false), sides: W.map(w => { const d = w.DUEL; return { on: d.state().on, shots: d.shots, intoNet: d.net, kinds: d.kinds, fouls: d.fouls, errors: d.errors }; }) });
  const stop = () => { document.querySelectorAll("iframe").forEach(f => f.remove()); if (saved) { localStorage.clear(); saved.forEach(([k, v]) => localStorage.setItem(k, v)); } return "stopped, saved progress put back"; };
  return { start, run, report, stop, get W() { return W; } };
})();
