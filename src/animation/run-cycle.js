// =====================================================================
// RUN CYCLE — picks the animation frame for a player from how they're moving. Owner: Animator (agents/animator/).
//
// Anim.frame(p, B, near, id) → { kind, dir, frame, turn, bob, lean, crouch, feet: [left, right], knees, arms }
//   kind  : "ready" | "receive" | "run" | "backpedal" | "siderun" | "shuffle" | "plant" | "split" | "slide"
//   dir   : where the body travels on screen: "away" (up the screen) | "toward" | "left" | "right" | null
//   frame : 0..19 — every moving kind is a 20-frame cycle (one full stride: left step + right step)
//   turn  : −1..1 how far the body is turned sideways toward screen left/right (side runs show the profile)
//   feet[k]  : { dx, dy, lift, sole } — dx sideways from the hip (body widths, + = screen right), dy depth
//              (heights, + = farther from the camera, i.e. up the screen), lift (heights), sole 0..1 = how much
//              of the shoe's sole faces the camera (a heel kick seen from behind)
//   knees[k] : { dx, dy } extra knee drive (body widths / heights) on top of the hip–foot midpoint
//   arms[k]  : swing −1..1, + = hand forward in the direction of travel, opposite to the same-side leg
//   hip   : how far the hips are turned, radians (+ = toward screen right, 0 = to the net); whole: the whole figure turned round on top (droprun)
//   bob, lean (screen-x), crouch, bend (upper body tipped forward: shoulders drop toward the hips): heights
// Units are fractions of the sprite's height/width, so the same frames fit every player's real size.
//
// THE 20 FRAMES are built once per player and kind from a running gait model (stance ~38% of a step, a
// swing that lifts the heel then drives the knee, two flight bounces per stride, arms opposite the legs),
// shaped by that player's GAIT. Between two frames the pose is tweened, so even slow-motion running is fluent.
// The game's physics never reads this: animation follows the body, it never moves it.
// =====================================================================
(function () {
  const N = 20;                                           // frames per stride cycle
  // Each pro's running style. stride/knee/bounce/arm scale the gait; cadence scales strides per second.
  //   Sinner  — long levers, glides: long stride, little bounce, quiet arms, upright.
  //   Alcaraz — explosive and low: quicker steps, high knee drive, big bounce and arm action.
  const GAIT = {
    sinner:  { stride: 1.06, cadence: 0.95, knee: 0.9,  bounce: 0.75, arm: 0.85, crouch: 0.000, lean: 0.035 },
    alcaraz: { stride: 0.94, cadence: 1.10, knee: 1.25, bounce: 1.25, arm: 1.2,  crouch: 0.015, lean: 0.055 },
  };
  const DEF = { stride: 1, cadence: 1, knee: 1, bounce: 1, arm: 1, crouch: 0.008, lean: 0.045 };
  const reduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // One leg over a stride. psi 0..1: stance (foot planted, sweeping back under the hip), then swing
  // (heel kicks up, knee drives through, foot reaches forward to land). along: + = ahead in the direction of travel.
  function leg(psi, S, L, K, stance) {
    psi = ((psi % 1) + 1) % 1;
    if (psi < stance) { const u = psi / stance; return { along: S * (1 - 2 * u), lift: 0, knee: 0, kick: 0 }; }
    const u = (psi - stance) / (1 - stance), sw = Math.sin(Math.PI * u);
    return { along: -S * Math.cos(Math.PI * u), lift: L * sw * (1.25 - 0.5 * u),       // highest early: the heel kick
             knee: K * Math.sin(Math.PI * Math.min(1, u * 1.3)), kick: u < 0.55 ? Math.sin(Math.PI * u / 0.55) : 0 };
  }

  // Build the 20 frames for one player, kind and screen direction.
  function build(g, kind, dir) {
    const out = [];
    for (let f = 0; f < N; f++) {
      const ph = f / N, two = Math.cos(4 * Math.PI * ph);  // two steps per stride: two bounces
      let fr;
      if (kind === "shuffle") {                            // side-step: feet apart → together (a small hop) → apart, square to the net
        const s = dir === "right" ? 1 : -1, c = Math.cos(2 * Math.PI * ph), open = 0.25 + 0.13 * c;
        const lead = s > 0 ? 1 : 0, hopL = Math.max(0, -c) * 0.025;
        fr = { bob: -0.012 * g.bounce + 0.012 * g.bounce * Math.max(0, -c), lean: s * 0.035, crouch: 0.032 + g.crouch, turn: 0,
               feet: [0, 1].map(k => ({ dx: (k ? 1 : -1) * open + s * 0.05 * Math.sin(2 * Math.PI * ph), dy: 0, lift: k === lead ? hopL * 1.4 : hopL, sole: 0 })),
               knees: [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }], arms: [0.25, 0.25] };
      } else {
        const back = kind === "backpedal", side = kind === "siderun", drop = kind === "droprun";
        const S = (back ? 0.12 : 0.24) * g.stride, L = (back ? 0.06 : 0.18) * g.stride, K = (back ? 0.03 : 0.08) * g.knee;
        const legs = [leg(ph, S, L, K, back ? 0.5 : 0.38), leg(ph + 0.5, S, L, K, back ? 0.5 : 0.38)];
        const flight = (0.5 + 0.5 * two);                  // 1 at push-off/flight, 0 at mid-stance
        const bob = (back ? 0.008 : 0.022) * g.bounce * flight - (back ? 0.004 : 0.012) * g.bounce;
        const feet = [], knees = [];
        for (let k = 0; k < 2; k++) {
          const l = legs[k], base = (k ? 0.17 : -0.17) * (drop ? 0.45 : 1);   // turn-and-run: hips side-on, the feet nearly in one line
          if (side) {                                       // profile: the stride runs along screen x, legs nearly overlap
            const s = dir === "right" ? 1 : -1;
            feet.push({ dx: base * 0.35 + s * l.along / 0.3, dy: (k ? -0.012 : 0.012), lift: l.lift, sole: 0, al: l.along, kn: l.knee });
            knees.push({ dx: s * l.knee / 0.3 * 1.4, dy: 0 });
          } else {                                          // away / toward: the stride runs in depth
            const s = dir === "away" ? 1 : -1;
            feet.push({ dx: base, dy: s * l.along, lift: l.lift, sole: dir === "away" && !back && !drop ? l.kick : 0, al: l.along, kn: l.knee });
            knees.push({ dx: 0, dy: s * l.knee });
          }
        }
        const armL = -legs[0].along / S, armR = -legs[1].along / S;   // each arm opposite its own leg
        fr = { bob, lean: 0, crouch: (back ? 0.03 : 0.02) + g.crouch, turn: side ? (dir === "right" ? 1 : -1) : 0,
               feet, knees, arms: [armL * g.arm, armR * g.arm] };
      }
      fr.frame = f; out.push(fr);
    }
    return out;
  }

  const cache = {};
  const framesFor = (id, kind, dir) => {
    const key = id + "|" + kind + "|" + dir;
    return cache[key] || (cache[key] = build(GAIT[id] || DEF, kind, dir));
  };

  const lerp = (a, c, t) => a + (c - a) * t;
  function tween(A, C, t) {                               // blend two frames (and two different kinds when changing direction)
    const mix = (a, c) => ({ dx: lerp(a.dx, c.dx, t), dy: lerp(a.dy || 0, c.dy || 0, t), lift: lerp(a.lift, c.lift, t), sole: lerp(a.sole || 0, c.sole || 0, t), al: lerp(a.al || 0, c.al || 0, t), kn: lerp(a.kn || 0, c.kn || 0, t) });
    const km = (a, c) => ({ dx: lerp(a.dx, c.dx, t), dy: lerp(a.dy, c.dy, t) });
    return { bob: lerp(A.bob, C.bob, t), lean: lerp(A.lean, C.lean, t), crouch: lerp(A.crouch, C.crouch, t), turn: lerp(A.turn, C.turn, t), bend: lerp(A.bend || 0, C.bend || 0, t),
             feet: [mix(A.feet[0], C.feet[0]), mix(A.feet[1], C.feet[1])], knees: [km(A.knees[0], C.knees[0]), km(A.knees[1], C.knees[1])],
             arms: [lerp(A.arms[0], C.arms[0], t), lerp(A.arms[1], C.arms[1], t)] };
  }
  const still = (o) => Object.assign({ turn: 0, knees: [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }] }, o,
    { feet: o.feet.map(f => ({ dy: 0, sole: 0, ...f })) });

  /* SIDE-ON RUNNING AND TURN-AND-RUN (Ryan, Dec 10: "running across the court facing to a side of the court").
     Standards and sources: datasets/anatomy/movements/MOTION-STANDARDS.md. A "run" is one continuous move in one
     direction (it starts when the body leaves the ready pose or reverses). Its LENGTH = metres already covered in this
     run + metres still to go. Still to go comes from the goal drawPlayer passes in ({ x, y, t }: the ball's end point,
     t = seconds to contact; the body stops ~0.75 × reach beside it); with no goal (recovery, walking about) only a clear
     sprint turns side-on.
       - sideways run of ≥ SIDE.enter m (still ≥ SIDE.minLeft to go; from the first step, speed ≥ SIDE.minSpeed) → "siderun": the body turns
         side-on (turn ±SIDE.turn, eased in frame()); shorter → "shuffle", square to the net (SOURCED: shuffle for a step
         or two, crossover and run for longer);
       - squares up (back to "shuffle": the adjustment steps into the plant) when < SIDE.exitLeft m, or < SIDE.exitT s with
         < SIDE.lateLeft m to go (further than that he cannot set up anyway: he keeps sprinting side-on),
         or the speed falls under SIDE.exitSpeed; no second side-on turn in the same run unless ≥ SIDE.reenter m
         remain;
       - backward run of ≥ SIDE.enter m → "droprun" (drop step, turn and run, hips open to the
         ball's side) instead of a long "backpedal"; short backward moves stay a backpedal (SOURCED: pivot and run,
         don't backpedal, for deep balls and lobs).
     Hysteresis: enter > exit, and lateral vs depth needs 1.2× to enter and 0.85× to stay, so kinds never flicker.
     All thresholds GAME-DESIGN (the ~2 m line is the plan's; the rest tuned by the sim in agents/animator/LOG.md). */
  const SIDE = { enter: 2.0, minLeft: 0.9, minSpeed: 0.6, exitLeft: 0.55, exitT: 0.32, lateLeft: 1.5, exitSpeed: 1.1, reenter: 1.8, turn: 0.9, dropTurn: 0.9, dropWhole: 1.1, dropHip: 1.45, head: 0.35, noGoalSpeed: 0.62, noGoalCovered: 0.5 };
  function runPlan(p, B, near, goal, sp, side, fwd, top) {
    let r = p._rp;
    const latNow = r && !r.fresh && r.lat ? Math.abs(side) > Math.abs(fwd) * 0.85 : Math.abs(side) > Math.abs(fwd) * 1.2;
    const sgn = latNow ? Math.sign(side) : Math.sign(fwd);
    if (!r || r.lat !== latNow || r.sgn !== sgn || r.fresh) {     // a new run: new direction, or out of the ready pose
      r = p._rp = { lat: latNow, sgn, x0: p.x, y0: p.y, on: false, done: false, fresh: false, turnSign: null };
    }
    const covered = latNow ? Math.abs(p.x - r.x0) : Math.abs(p.y - r.y0);
    const hasGoal = !!(goal && Number.isFinite(goal.x) && Number.isFinite(goal.y));
    let left = 0, t = Infinity;
    if (hasGoal) {                                                // metres still to go toward the hitting spot, in this run's direction
      const reach = (B && B.reach) || 1.6;
      const d = latNow ? (goal.x - p.x) * sgn : Math.abs(goal.y - p.y);
      left = Math.max(0, d - (latNow ? 0.75 : 0.3) * reach);
      if (Number.isFinite(goal.t)) t = goal.t;
    }
    r.left = left; r.covered = covered;
    const back = !latNow && (fwd < -0.3 || (r.back && fwd < 0));   // once going back, the slow end of the run is still a backpedal (no "run" toward the camera)
    r.back = back;
    if (latNow || back) {
      const canEnter = hasGoal ? covered + left >= SIDE.enter && left >= SIDE.minLeft
                               : sp >= top * SIDE.noGoalSpeed && covered >= SIDE.noGoalCovered;   // no goal: only a clear sprint
      const quit = hasGoal ? left < SIDE.exitLeft || (t < SIDE.exitT && left < SIDE.lateLeft) || (sp < SIDE.exitSpeed && covered > 0.5)   // a stopped run squares up too
                           : sp < top * 0.42;
      const minSp = hasGoal ? SIDE.minSpeed : top * SIDE.noGoalSpeed;   // with a goal the first step is already the crossover
      if (!r.on && canEnter && !quit && sp >= minSp && (!r.done || left >= SIDE.reenter)) r.on = true;
      else if (r.on && quit) { r.on = false; r.done = true; }
    } else r.on = false;
    const kind = latNow ? (r.on ? "siderun" : "shuffle") : back ? (r.on ? "droprun" : "backpedal") : "run";
    // turn-and-run opens the hips toward the ball's side (screen x = court x for both ends), else the way he drifts
    if (kind === "droprun" && r.turnSign == null) r.turnSign = Math.sign(hasGoal ? goal.x - p.x : side) || 1;
    return { kind, lat: latNow, turnSign: r.turnSign || 1 };
  }

  /* STANCE HINT for the stroke chain (the Body Animator reads it later):
     Anim.stanceFor(p, ballSide, timeToContact, opts) → "open" | "semi" | "neutral" | "closed"
       p        the body (pos[i]; reads vx)
       ballSide "fh" | "bh", or a number (> 0 forehand side, < 0 backhand side)
       timeToContact  seconds until contact (null = plenty)
       opts     { top: m/s (default 6), oneHanded, slice, forward: m/s toward the net (+ = stepping in),
                  wide: m the ball is beyond a comfortable reach }
     Rules (the situations are SOURCED in MOTION-STANDARDS.md; the thresholds are GAME-DESIGN):
       forehand: rushed (< 0.35 s), wide (> 0.25 m) or sprinting sideways (> 0.6 × top) → "open";
                 stepping in (≥ 1.5 m/s toward the net: short ball, approach) → "neutral"; otherwise → "semi"
       backhand: slice or one-handed → "closed" (a rushed two-handed slice → "open");
                 rushed (< 0.35 s) or wide (> 0.35 m) → "open"; on the run sideways with time → "closed";
                 otherwise → "neutral" */
  function stanceFor(p, ballSide, timeToContact, opts) {
    const o = opts || {}, top = o.top || 6, fh = typeof ballSide === "number" ? ballSide > 0 : ballSide !== "bh";
    const t = timeToContact == null ? 9 : timeToContact, lat = Math.abs((p && p.vx) || 0) / top, fwd = o.forward || 0, wide = o.wide || 0;
    if (fh) {
      if (t < 0.35 || wide > 0.25 || lat > 0.6) return "open";
      return fwd >= 1.5 ? "neutral" : "semi";
    }
    if (o.slice || o.oneHanded) return o.slice && !o.oneHanded && t < 0.25 ? "open" : "closed";
    if (t < 0.35 || wide > 0.35) return "open";
    return lat > 0.6 ? "closed" : "neutral";
  }

  function pick(p, B, near, id, goal, clockNow) {
    const sp = Math.hypot(p.vx, p.vy), top = B.top || 6;
    const fwd = near ? p.vy : -p.vy;                       // + = toward the net, whichever side you're on
    const side = p.vx;                                     // + = screen right (court x)
    const up = p.vy > 0;                                   // moving up the screen (away from the camera)
    if (p.slideK > 0 && window.SlidePose && (p.slide > 0 || sp < 1.6)) return still(SlidePose.frame(p, p.slideK, p.wd || 0.3, near ? 1 : -1, p.rh || 1));   // SLIDE: nearly a split (slide-pose.js)
    if (p.air > 0) return still({ kind: "split", dir: null, frame: 0, bob: -0.035, lean: 0, crouch: 0.025,
                            feet: [{ dx: -0.3, lift: 0.04 }, { dx: 0.3, lift: 0.04 }], arms: [0.3, 0.3] });
    if (p.plant > 0) {                                     // changing direction: plant wide and low, lean against the old way
      const back = -Math.sign(side || 1);
      return still({ kind: "plant", dir: null, frame: 0, bob: -0.03, lean: back * 0.04, crouch: 0.05,
               feet: [{ dx: -0.42, lift: 0 }, { dx: 0.42, lift: 0 }], arms: [0.4, 0.4] });
    }
    const q0 = p.rest || 0, q = q0 * q0 * (3 - 2 * q0), ready = 1 - q, at = (a, c) => a + (c - a) * q;   // q: 1 = standing at ease between points (index.html restStep), 0 = ready to play
    p._still = p._still ? sp < 0.65 : sp < 0.35;         // hysteresis: no flicker between ready and moving at walking pace
    if (p._still && p.receiving) {                         // RETURN STANCE: squat low, feet wide, bent forward over the knees,
      const t = p.run;                                     // weight rocking side to side, a light bounce on the toes
      return still({ kind: "receive", dir: null, frame: 0, bob: reduce() ? 0 : Math.abs(Math.sin(t * 5.2)) * 0.008, lean: reduce() ? 0 : Math.sin(t * 2.6) * 0.012,
               crouch: at(0.048, 0), bend: at(0.045, 0.003), feet: [{ dx: -at(0.4, 0.2), lift: 0 }, { dx: at(0.4, 0.2), lift: 0 }], arms: [0.3, 0.3] });
    }
    if (p._still) {                                        // ready position: feet apart, knees soft, a slow breath
      const breathe = reduce() ? 0 : Math.sin(p.run * 2.2) * 0.006;
      return still({ kind: "ready", dir: null, frame: 0, bob: breathe * ready, lean: reduce() ? 0 : Math.sin(clockNow * 0.55) * 0.006 * q, crouch: at(0.014, 0),   // at ease: his weight drifts slowly from leg to leg
               bend: at(0.012, 0.002), feet: [{ dx: -at(0.28, 0.19), lift: 0 }, { dx: at(0.28, 0.19), lift: 0, dy: 0.012 * q }], arms: [0.2 * ready, 0.2 * ready] });
    }
    const g = GAIT[id] || DEF;
    // Gait phase: strides per second rise with speed (≈1.1/s jogging → ≈1.7/s sprinting), shaped by the player's cadence.
    const rate = (0.9 + 0.11 * sp) * g.cadence / (0.4 + sp / 3);   // phase per unit of p.run (which moveBody advances)
    const dRun = p._animRun == null ? 0 : Math.max(0, p.run - p._animRun);
    p._animRun = p.run; p._phase = ((p._phase || 0) + dRun * rate) % 1;
    const plan = runPlan(p, B, near, goal, sp, side, fwd, top);
    const kind = plan.kind, dir = plan.lat ? (side > 0 ? "right" : "left") : (up ? "away" : "toward");
    const F = framesFor(id || "_", kind, dir), x = p._phase * N, k = Math.floor(x) % N;
    const fr = tween(F[k], F[(k + 1) % N], reduce() ? 0 : x - Math.floor(x));   // a fresh copy: the cache stays clean
    const stride = Math.min(1, sp / top);                  // faster = longer, higher steps
    const sc = 0.45 + 0.55 * stride;
    fr.feet = fr.feet.map((f, j) => ({ ...f, dy: f.dy * sc, lift: f.lift * sc,
                                        dx: kind === "siderun" ? f.dx * sc : f.dx }));
    fr.knees = fr.knees.map(kk => ({ dx: kk.dx * sc, dy: kk.dy * sc }));
    fr.bob *= sc;
    const tilt = Math.max(-1, Math.min(1, side / top));
    if (kind === "run" || kind === "backpedal") fr.lean += tilt * g.lean;   // lean into a diagonal
    if (kind === "siderun") fr.lean += Math.sign(side) * g.lean * stride;  // lean into the run
    if (kind === "siderun") fr.turn = Math.sign(side) * SIDE.turn;          // side-on: hips and shoulders to the run, chest still a little open to the ball
    if (kind === "droprun") fr.turn = plan.turnSign * SIDE.dropTurn;       // turn and run back: hips open toward the ball's side
    if (kind === "run" || kind === "siderun" || kind === "droprun") {       // THE HIPS RUN WHERE HE RUNS (Dec 29): they faced the net while the legs crossed under them, up to 57 deg (a hip allows 20)
      const R = near ? 1 : -1, sgn = kind === "droprun" ? plan.turnSign : Math.sign(side) || 1, v = Math.max(sp, 0.01), dx = side / v, df = fwd / v;
      let way = Math.atan2(dx, df); if (kind === "droprun" && way * sgn < 0) way += 2 * Math.PI * sgn;      // round over the side he opened to
      if (kind === "droprun") { fr.whole = sgn * SIDE.dropWhole; fr.hip = sgn * Math.min(SIDE.dropHip, Math.max(0.6, way * sgn - 0.35 - SIDE.dropWhole)); }
      else fr.hip = Math.max(-1.36, Math.min(1.36, way * 0.87));
      const h = (p._animSmooth ? p._animSmooth.hip || 0 : 0) + (p._animSmooth ? p._animSmooth.whole || 0 : 0), wide = kind === "run" ? 0.040 : 0.022, wd = p.wd || 0.3;
      fr.feet = fr.feet.map((f, j) => { const w = (j ? 1 : -1) * wide, al = f.al * sc; return { ...f, dx: (dx * al + Math.cos(h) * w) / wd, dy: R * (df * al - Math.sin(h) * w) }; });
      fr.knees = fr.feet.map(f => ({ dx: dx * f.kn * sc / wd * 1.4, dy: R * df * f.kn * sc }));
    }
    return Object.assign(fr, { kind, dir, frame: k, headTurn: fr.turn * SIDE.head });
  }

  // FLUENT TRANSITIONS. Inside a cycle the 20 frames are already tweened. When the movement changes kind
  // (ready → shuffle → side run → plant → run …) the new pose is cross-faded from the last pose drawn over
  // BLEND seconds, so feet, knees and arms travel to their new place instead of jumping. Turn and lean ease too.
  const HIP_RATE = 13;  // 1/s, ESTIMATED: a side run's hips are round in about 0.2 s (peak near 12 rad/s)
  const TURN_RATE = 8;  // 1/s: ~0.37 s to 95 % of the side-on turn (GAME-DESIGN; the feet's 12/s read as a snap on a 2 m run)
  const RUN_KINDS = /^(run|backpedal|droprun|siderun|shuffle)$/;
  const BLEND = 0.1;   // Nov 30: 0.2 s made a direction change look late (Ryan: "too lagged")
  function frame(p, B, near, id, goal, clockS) {
    const now = clockS != null ? clockS : performance.now() / 1000, fr = pick(p, B, near, id, goal, now);
    if (!RUN_KINDS.test(fr.kind) && p._rp) p._rp.fresh = true;   // out of the run: the next move is a new run
    const s = p._animSmooth || (p._animSmooth = { turn: 0, lean: 0, kind: fr.kind, from: null, t: 9, last: null, at: now });
    const dt = Math.min(0.1, Math.max(0, now - s.at)); s.at = now;
    if (reduce()) { s.last = fr; s.kind = fr.kind; if (fr.headTurn == null) fr.headTurn = fr.turn; return fr; }
    if (fr.kind !== s.kind || fr.dir !== s.dir) { s.from = s.last; s.t = 0; s.kind = fr.kind; s.dir = fr.dir; }
    s.t += dt;
    const k = 1 - Math.exp(-dt * 12);                      // time-based easing: the same feel at 30, 60 or 120 fps
    const kt = 1 - Math.exp(-dt * TURN_RATE);             // the side-on turn eases slower than the feet: hips and shoulders swing round, never snap
    s.turn += (fr.turn - s.turn) * kt; s.lean += (fr.lean - s.lean) * k;
    s.head = (s.head || 0) + ((fr.headTurn || 0) - (s.head || 0)) * kt;
    const kh = 1 - Math.exp(-dt * HIP_RATE), hipOf = fr.hip != null ? fr.hip : Math.sign(fr.turn) * Math.acos(1 - 0.36 * Math.min(1, Math.abs(fr.turn)));   // the hips lead: they are round before the shoulders
    s.hip = (s.hip || 0) + (hipOf - (s.hip || 0)) * kh; s.whole = (s.whole || 0) + ((fr.whole || 0) - (s.whole || 0)) * kt;
    let out = fr;
    if (s.from && s.t < BLEND) {
      const w = 1 - s.t / BLEND, e = w * w * (3 - 2 * w); // smoothstep from the old pose to the new one
      out = Object.assign(tween(fr, s.from, e), { kind: fr.kind, dir: fr.dir, frame: fr.frame });
    }
    out.turn = s.turn; out.lean = s.lean; out.headTurn = s.head; out.hip = s.hip; out.whole = s.whole;
    s.last = out;
    return out;
  }


  window.Anim = { frame, FRAMES: N, GAIT, framesFor, stanceFor, SIDE };
})();
