/* LONG VOLLEYS (Ryan, Dec 26: "volleys that go long, behind the opponent so they can't get in place in time", "the ball is kind of half
   slapped", not a drop volley). The body's motion is fhVolley / bhVolley in src/body/stroke-chain.js; this file is the ball and the timing:
     meet(sh, me, o)   when and where a player will take this ball out of the air (stepRally's own volley rule, flown ahead), or null.
     spot(sh, me, o)   where the computer has to run to volley it, or null when it can't get there in time.
     aim(o)            the landing spot: deep, and BEHIND the opponent: on the side he is running away from; if he stands, the open side.
                       Your picked side always wins.
     pace(o)           speed: a half swing on a ball that is still coming fast. A low ball has to be lifted, so it goes slower.
   All numbers are GAME-DESIGN. The computer and you use the same ones. Test: jsc tests/volley.jsc.js */
(function (root) {
  const V = { deep: [9.9, 11.25], wide: 3.8, stand: [2.7, 3.8], step: [2.3, 3.4], moving: 1.2,   // m: depth past the net; how wide; how far behind a running opponent
              base: 21, set: 6, spread: 1.6, bonus: 0.6, def: 2.5,                               // m/s: speed = base + set·q + …
              low: 1.0, lowK: 6, min: 11.5,                                                      // m, m/s per metre under `low`: a ball at the shoelaces is only lifted back
              g: 8.6, sd: 0.4, endZ: 0.75,                                                       // m/s²: a little backspin carries it; m: the usual scatter
              net: { from: 9.5, near: 6.5, share: 0.45, stay: 0.85, y: 3.4, side: 0.35 },       // the computer comes in behind a short ball
              stepIn: { t: 0.12, by: 0.8, min: 1.5 } };                                          // s, m, m from the net: the body goes through the ball
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  function at(sh, t, flightZ) {
    const u = t / sh.t1;
    return { x: sh.from.x + (sh.bounce.x - sh.from.x) * u + sh.curve * Math.sin(Math.PI * u), y: sh.from.y + (sh.bounce.y - sh.from.y) * u, z: flightZ(sh, u), u };
  }
  /* o = { reach (volley reach, m), near (m: hit at once inside this), top (m: highest ball that is a volley), side (±1: his half), flightZ, smash: z → true if that is a smash } */
  function meet(sh, me, o) {
    if (!sh || sh.isServe || sh.bounced || sh.t >= sh.t1) return null;
    let prev = Infinity;
    for (let t = sh.t; t < sh.t1; t += 1 / 60) {
      const b = at(sh, t, o.flightZ); if (Math.sign(b.y) !== o.side) continue;
      const over = !!o.smash && b.u > 0.5 && o.smash(b.z);                         // high enough to smash
      if (!over && (b.z <= 0.2 || b.z >= o.top)) continue;
      const lead = Math.min(t - sh.t, 0.45), d = Math.hypot(b.x - me.x - (me.vx || 0) * lead, b.y - me.y - (me.vy || 0) * lead), passing = d > prev;
      prev = d;
      if (d <= o.reach && (passing || d < o.near)) return over ? null : { t: t - sh.t, x: b.x, y: b.y, z: b.z };
    }
    return null;
  }
  /* o adds { run (m/s he can keep up) }. The spot is beside the ball's path (0.45 m), so he swings with room, never with the ball in his ribs. */
  function spot(sh, me, o) {
    if (!sh || sh.isServe || sh.lob || sh.bounced) return null;
    let best = null;
    for (let t = sh.t; t < sh.t1; t += 1 / 60) {
      const b = at(sh, t, o.flightZ); if (Math.sign(b.y) !== o.side || Math.abs(b.y) < 1.3 || b.z < 0.35 || b.z >= o.top) continue;
      const s = Math.sign(b.x - me.x) || 1, x = b.x - s * 0.45, d = Math.hypot(x - me.x, b.y - me.y), late = d - o.run * Math.max(0, t - sh.t - 0.08) - 0.5 * o.reach;
      if (late <= 0 && (!best || d < best.d)) best = { x, y: b.y, z: b.z, t: t - sh.t, d };
    }
    return best;
  }
  /* o = { opp: {x, vx}, side: −1 | 0 | 1 | null (your picked side, world x), sign (±1: his half), rnd } */
  function aim(o) {
    const rnd = o.rnd || Math.random, r = (a, b) => a + (b - a) * rnd(), opp = o.opp;
    let x;
    if (o.side) x = o.side * r(V.stand[0], V.wide);
    else if (o.side === 0) x = r(-0.8, 0.8);
    else if (Math.abs(opp.vx || 0) > V.moving) x = opp.x - Math.sign(opp.vx) * r(V.step[0], V.step[1]);   // back where he came from
    else x = -(Math.sign(opp.x) || (rnd() < 0.5 ? 1 : -1)) * r(V.stand[0], V.stand[1]);
    return { x: clamp(x, -V.wide, V.wide), y: o.sign * r(V.deep[0], V.deep[1]) };
  }
  /* o = { q, z (contact height), mom (m/s from his own run), bonus (Strength), posture, legs, rnd } */
  function pace(o) {
    const s = V.base + V.set * o.q + V.spread * (o.rnd || Math.random)() + V.bonus * (o.bonus || 0) + (o.mom || 0) - V.def * (o.posture || 0) - V.lowK * Math.max(0, V.low - o.z);
    return Math.max(V.min, s) * (o.legs || 1);
  }
  /* Does the computer follow its ball to the net? y = how far from the net it hit. */
  const comesIn = (y, rnd = Math.random) => Math.abs(y) < V.net.near ? rnd() < V.net.stay : Math.abs(y) < V.net.from ? rnd() < V.net.share : false;
  root.Volley = { V, meet, spot, aim, pace, comesIn };
})(typeof window !== "undefined" ? window : globalThis);
