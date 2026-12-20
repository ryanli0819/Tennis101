/* ONE BOUNCE RULE (Ryan, Dec 19: "minusing the friction of the ball on the ground ... the angle of hitting down should be almost the angle of
   going up"). The ball leaves the court from the speed and angle it landed with, then flies under real gravity to its second bounce:
     up      = e × the speed it came down with            (e: how lively the court is; less with backspin)
     forward = the speed it came in with − mu × (1 + e) × the speed it came down with   (friction while it slides),
               never less than ROLL of what it had (then it stops sliding and rolls)
   So a fast, shallow ball (smash, flat drive) goes on low and fast at almost the angle it came in with; a steep ball grips and jumps.
   Serves and lobs keep their designed bounce height (SERVE_KIND, LobView), reached under real gravity.
   All numbers are GAME-DESIGN, tuned with tools/body3d/sim.js so a robot player wins about as often as before the rule (46 % against 51 %);
   e is lower and mu higher than a real court, because the game's balls land faster and steeper than real ones.
   Bounce.settle(sh, o) only writes sh.end, sh.t2 and sh.kick, so every reader keeps its formula:
     z(u) = end.z·u + 3.6·bounce·kick.up·u(1−u),  u = time since the bounce / t2. */
(function (root) {
  const G = 9.81, DRAG = 0.8;                                   // the air takes ~20 % of a ball's average speed by the time it lands
  const COURT = { hard: { e: 0.52, mu: 0.8 }, clay: { e: 0.57, mu: 0.9 }, grass: { e: 0.46, mu: 0.6 } };
  const SPIN = { drive: { e: 1, roll: 0.6 }, slice: { e: 0.95, roll: 0.5 }, smash: { e: 1.3, roll: 0.6 }, lob: { e: 1, roll: 0.5 } };
  const END = { near: 0.4, deep: 14.4, wide: 7.6, lo: 0.4, hi: 1.75 };   // where a ball can be met: s after the bounce, m, m, height
  const WALL = { y: 17, x: 9.5 };                               // past these the ball has left the court
  const lift = B => 3.6 * B;

  function landing(sh) {                                        // the speed it lands with, forward and down
    const dx = sh.bounce.x - sh.from.x, dy = sh.bounce.y - sh.from.y, d = Math.hypot(dx, dy) || 1;
    const script = (sh.from.z + sh.arc * (1 + (sh.skew || 0))) / sh.t1, fall = sh.from.z / sh.t1 + G / 2 * sh.t1;   // a flat ball is drawn straighter than it falls
    return { v: d / sh.t1 * DRAG, down: Math.max(script, fall), dx: dx / d, dy: dy / d, d };
  }
  function rebound(sh, o) {
    const L = landing(sh), C = COURT[o.surface] || COURT.hard, P = SPIN[sh.type] || SPIN.drive, low = Math.max(0, Math.min(1, (0.32 - L.down / L.v) / 0.12)), e = C.e * P.e * (1 + (sh.type === "drive" ? 0.3 * low : 0));   // a shallow ball keeps more of its bounce
    let up = e * L.down;
    if (sh.isServe || sh.type === "lob") {                      // its designed peak height
      const H = lift(o.bounce) * sh.kick.up, u = Math.min(1, 0.5 + sh.end.z / (2 * H)); up = Math.sqrt(2 * G * (sh.end.z * u + H * u * (1 - u)));
    }
    return { ...L, up, out: Math.max(P.roll * L.v, L.v - C.mu * (1 + e) * L.down) };
  }
  function settle(sh, o) {                                      // o = { surface, bounce: SURF().bounce }
    const R = rebound(sh, o), z = t => R.up * t - G / 2 * t * t, land = 2 * R.up / G;
    const depth = t => Math.abs(sh.bounce.y + R.dy * R.out * t), ok = t => depth(t) <= END.deep && Math.abs(sh.bounce.x + R.dx * R.out * t) <= END.wide;
    let t = Math.max(END.near, Math.abs(sh.end.y - sh.bounce.y) / Math.max(0.1, Math.abs(R.dy) * R.out));   // the depth the shot was planned for
    while (t > 0.12 && !ok(t)) t -= 0.01;                        // a deep, hard ball is met early, near the baseline
    if (sh.type !== "lob" && z(t) > END.hi) {                   // over his head there: later if it comes down in time, else on the rise
      let a = t; while (a < land && z(a) > END.hi) a += 0.01;
      if (ok(a)) t = a; else while (t > 0.12 && z(t) > END.hi) t -= 0.01;
    }
    while (t > END.near && z(t) < END.lo && t > R.up / G) t -= 0.01;   // before it dies
    const bend = sh.isServe ? sh.kick.side : -Math.PI * sh.curve * R.out * t / R.d;   // it goes on the way it was bending
    sh.end = { x: sh.bounce.x + R.dx * R.out * t, y: sh.bounce.y + R.dy * R.out * t, z: z(t) };
    sh.t2 = t; sh.kick = { up: G / 2 * t * t / lift(o.bounce), side: bend };
    return sh;
  }
  /* u at which the ball is dead: the second bounce, or gone past the walls. */
  function deadAt(sh, bounce) {
    const H = lift(bounce) * sh.kick.up, u2 = H > 1e-6 ? 1 + sh.end.z / H : 1.3;
    const past = (b, v, w) => Math.abs(v) < 1e-6 ? Infinity : (Math.sign(v) * w - b) / v;
    return Math.max(1.05, Math.min(u2, past(sh.bounce.y, sh.end.y - sh.bounce.y, WALL.y), past(sh.bounce.x, sh.end.x - sh.bounce.x + sh.kick.side, WALL.x)));
  }
  root.Bounce = { settle, rebound, landing, deadAt, COURT, SPIN, END, WALL, G };
})(typeof window !== "undefined" ? window : globalThis);
