/* BALL KIDS AND THE DEAD BALL (Ryan, Dec 18: "The ball boys are rushing onto the court every single time, even when the balls are going to the
   back. Only when the ball doesn't go over the net, that's when the ball boys come to pick the ball up").
   When a point ends the ball is not deleted: it drops, bounces, rolls, hits the net or the back wall, and stops (Newton: gravity, bounce and
   rolling drag per surface). The kids then follow one rule, by where it lies:
     short of the net (it never got over, or fell back off the tape)  -> the kid at that net post runs on, bends down, picks it up, runs back, kneels
     anywhere else                                                    -> nobody runs on; it rolls to the back, and the kid at that corner steps over to it
   A kid at the back also brings a player his towel (towel / release; src/court/towel.js) and stays behind the baseline.
   Pure state, no drawing, no Math.random: BallKids.make() -> { drop(ball, v), step(dt), ball, kids, clear(), busy }.
   Places: GAME-DESIGN from the film notes (datasets/walkon/walkon.grok.json ball_kids). Speeds: GAME-DESIGN, a jogging teenager. */
(function (root) {
  const G = 9.81, R = 0.033, WALL = 17.3, SIDE = 9.0, NET_ZONE = 3.0, RUN = 6.2, WALK = 2.2, ACC = 9, PICK = 0.45, ASIDE = 0.42;
  const netH = x => 0.914 + 0.156 * Math.min(1, Math.abs(x) / 6.4);                          // SOURCED ITF: 0.914 m at the strap, 1.07 m at the posts
  const HOMES = [
    { id: "netL", x: -7.6, y: 0.5, job: "net" }, { id: "netR", x: 7.5, y: 0.5, job: "net" },
    { id: "farL", x: -5.7, y: 18, job: "back" }, { id: "farR", x: 5.7, y: 18, job: "back" }, { id: "nearL", x: -5.7, y: -18, job: "back" }, { id: "nearR", x: 5.7, y: -18, job: "back" }];
  function make(surface) {
    const roll = { clay: 1.5, grass: 1.2, hard: 0.9 }[surface] || 0.9, rest = { clay: 0.62, grass: 0.55, hard: 0.66 }[surface] || 0.62;   // rolling drag m/s², bounce (GAME-DESIGN, from the ITF pace order)
    const S = { ball: null, kids: HOMES.map(h => ({ ...h, hx: h.x, hy: h.y, v: 0, run: 0, gait: 0, pick: 0, kneel: h.job === "net" ? 1 : 0, dir: null, state: "home", t: 0, has: false })) };
    S.drop = (b, v) => { S.ball = { x: b.x, y: b.y, z: Math.max(R, b.z), vx: v.x, vy: v.y, vz: v.z, still: 0, t: 0, side: Math.sign(b.y) || 1, held: false }; S.kids.forEach(k => { if (k.state === "go" || k.state === "pick") k.state = "back"; }); };
    S.clear = () => { S.ball = null; };
    /* the towel: the nearest free kid of that end (+1 far, -1 near) runs to (x, y) and faces `face`; release() sends him home, with the towel or without it */
    S.towel = (end, x, y, face) => { const k = S.kids.filter(k => k.job === "back" && Math.sign(k.hy) === end && k.state === "home").sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0]; if (!k) return null; Object.assign(k, { state: "bring", off: 0, aside: false, tx: x, ty: end * Math.max(11.95, end * y), face, towel: true, ran: true, t: 0 }); return k; };
    S.release = (k, has) => { if (k && (k.state === "bring" || k.state === "wait")) { k.state = "back"; k.towel = !!has; } };
    Object.defineProperty(S, "busy", { get: () => S.kids.some(k => k.job === "net" && k.state !== "home") });
    function fly(b, dt) {
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++) {
        const y0 = b.y; if (b.z > R + 1e-4 || b.vz > 0) b.vz -= G * h;
        b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
        if (y0 * b.y <= 0 && y0 !== b.y && Math.abs(b.x) < 6.4) {                              // the net stops it, or the tape slows it
          if (b.z < netH(b.x) - 0.02) { const s = Math.sign(y0) || b.side; b.y = s * 0.06; b.vy = s * Math.min(0.9, Math.abs(b.vy) * 0.06); b.vx *= 0.25; b.vz = Math.min(b.vz, 0); } }
        if (b.z <= R) { b.z = R; if (b.vz < -0.55) { b.vz = -b.vz * rest; b.vx *= 0.82; b.vy *= 0.82; } else { b.vz = 0; const s = Math.hypot(b.vx, b.vy), k = s > 0 ? Math.max(0, s - roll * h) / s : 0; b.vx *= k; b.vy *= k; } }
        if (Math.abs(b.y) > WALL) { b.y = Math.sign(b.y) * WALL; b.vy *= -0.18; b.vx *= 0.5; }
        if (Math.abs(b.x) > SIDE && Math.abs(b.y) < WALL) { b.x = Math.sign(b.x) * SIDE; b.vx *= -0.18; b.vy *= 0.5; }
      }
      b.t += dt; b.still = Math.hypot(b.vx, b.vy) < 0.25 && b.z <= R + 0.01 ? b.still + dt : 0;
    }
    const turn = (a, to, dt) => { if (a == null) return to; let d = (to - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + Math.max(-14 * dt, Math.min(14 * dt, d)); };   // nobody turns round in one picture
    const go = (k, x, y, vmax, dt) => {                                                       // run to a spot: speeds up, brakes, faces where he is going
      const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy); if (d < 0.03) { k.v = 0; return true; }
      const want = Math.min(vmax, Math.sqrt(2 * ACC * 0.7 * d)); k.v += Math.max(-ACC * 1.6 * dt, Math.min(ACC * dt, want - k.v)); const s = Math.min(d, Math.max(0.25, k.v) * dt);
      k.x += dx / d * s; k.y += dy / d * s; k.run += s / 0.42 ; k.dir = turn(k.dir, Math.atan2(-dx / d, dy / d), dt); return false; };
    const ease = (a, b, r, dt) => a + (b - a) * Math.min(1, dt * r);
    S.step = dt => {
      const b = S.ball; if (b && !b.held) fly(b, dt);
      if (b && !b.held && !S.kids.some(k => k.state === "go" || k.state === "pick")) {
        const net = Math.abs(b.y) < NET_ZONE && Math.abs(b.x) < 6.4 && b.still > 0.12, back = Math.abs(b.y) > 12.5 && (b.still > 0.1 || Math.abs(b.y) > 16.4 && Math.hypot(b.vx, b.vy) < 2.5);
        if (net || back) { const c = S.kids.filter(k => k.job === (net ? "net" : "back") && k.state !== "bring" && k.state !== "wait" && (net || Math.sign(k.hy) === Math.sign(b.y))).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0]; if (c) { c.state = "go"; c.t = 0; } }
      }
      for (const k of S.kids) {
        const moving = k.state === "go" || k.state === "back" || k.state === "bring" || (k.state === "wait" && k.v > 0.05);
        if (k.state === "bring") { if (go(k, k.tx, k.ty, RUN * 1.1, dt)) { k.state = "wait"; k.t = 0; } }                     // with the towel, to his side
        else if (k.state === "wait") { k.t += dt; k.dir = turn(k.dir, k.face, dt); if (k.t > 5) k.state = "back";
          /* aside: a step back while he wipes his arm (his racket swings past there), and up to him again for the towel */
          const to = k.aside ? ASIDE : 0, was = k.off || 0; k.off = was + Math.max(-1.5 * dt, Math.min(1.5 * dt, to - was)); k.v = Math.abs(k.off - was) / dt; k.run += Math.abs(k.off - was) / 0.42;
          k.x = k.tx + Math.sin(k.face) * k.off; k.y = k.ty - Math.cos(k.face) * k.off; if (Math.abs(k.y) < 11.95) k.y = Math.sign(k.hy) * 11.95; }
        if (k.state === "go") { if (!b || b.held) k.state = "back"; else { const s = Math.sign(k.x - b.x) || 1, by = k.job === "net" ? (Math.abs(b.y) < 0.45 ? Math.sign(b.y) * 0.45 || 0.45 : b.y) : b.y;
          /* round the post first: nobody runs through the net */
          const cross = k.job === "net" && Math.sign(k.y || 1) !== Math.sign(b.y || 1) && Math.abs(k.x) < 6.9, tx = cross ? Math.sign(k.hx) * 7.1 : b.x + s * 0.38, ty = k.job === "net" && Math.abs(k.x) > 6.9 ? (Math.abs(k.y - by) > 0.15 ? by : by) : by;
          const post = k.job === "net" && Math.abs(k.x) > 6.9 && Math.abs(k.y - by) > 0.2; if (go(k, post ? Math.sign(k.hx) * 7.1 : tx, ty, k.job === "net" ? RUN : WALK, dt)) { k.state = "pick"; k.t = 0; k.dir = Math.atan2(-(b.x - k.x), b.y - k.y); } } }
        else if (k.state === "pick") { k.t += dt; if (k.t > PICK * 0.55 && b && !b.held) { b.held = true; k.has = true; S.ball = null; } if (k.t > PICK) k.state = "back"; }
        else if (k.state === "back") { const out = k.job === "net" && Math.abs(k.x) < 6.9, fix = k.job === "net" && !out && Math.abs(k.y - k.hy) > 0.2 && Math.abs(k.x) < 7.3;
          if (out ? (go(k, Math.sign(k.hx) * 7.1, k.y, RUN, dt), false) : fix ? (go(k, Math.sign(k.hx) * 7.2, k.hy, RUN, dt), false) : go(k, k.hx, k.hy, k.job === "net" ? RUN * 0.7 : k.ran ? RUN * 0.6 : WALK, dt)) { k.state = "home"; k.has = false; k.towel = false; k.ran = false; k.dir = null; } }
        k.gait = ease(k.gait, moving ? Math.min(1, k.v / 3.5) : 0, 12, dt); k.pick = ease(k.pick, k.state === "pick" && k.t < PICK * 0.7 ? 1 : 0, 14, dt); k.kneel = ease(k.kneel, k.state === "home" && k.job === "net" ? 1 : 0, 8, dt);
      }
    };
    return S;
  }
  const api = { make, netH, HOMES, NET_ZONE, WALL };
  root.BallKids = api; if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
