/* LOB VIEW (POV Camera agent, Dec 10 2026; docs/plans/POWER-LOB-STRETCH-PLAN.md section 3).
   Ryan: "for the high lobs the players couldn't really see the ball due to the sky and the trajectory and speed is not
   well designed; make the user experience the best: they can see where the lob is going and smash the ball hard".

   window.LobView, used by small hooks in index.html:
     LobView.plan(o)            -> the lob's flight (kind, landing, time in the air, arc, bounce)        planHigh
     LobView.arcFor(apex, z0)   -> the arc number of the game's scripted flight for a wanted apex
     LobView.smashTiming(o)     -> { s 0..1, sweet } how well a smash was timed                         hitBall
     LobView.smashSpeed(o)      -> m/s of a smash from its timing                                        planHigh
     LobView.smashOutMul(tm)    -> multiplier on the smash's miss chance / aim scatter                   hitBall
     LobView.smashCam(o)        -> the smash camera target { back, h, x, anchor: null, hz }              CAMS.smash
     LobView.drawGround(o)      -> landing ring + the shadow straight under the ball (court layer)       frame()
     LobView.drawBallMarks(o)   -> dark outline + short dark-edged trail behind a lob (before the sprite) drawBall
     LobView.enabled            -> false turns the marks off (for before/after measurements)

   Every number is labelled. GAME-DESIGN = chosen for play and readability, tuned by feel. Units: metres, seconds.

   The flight model of the game (stepRally): u = t / t1 goes 0..1 from contact to the bounce and
     z(u) = z0 (1 − u) + arc · u (1 − u),
   a parabola in u. Its top is apex = (arc + z0)² / (4 arc), so for a wanted apex H: arc = 2H − z0 + 2 √(H² − z0 H). */
(function () {
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* LOB FLIGHTS (GAME-DESIGN). Ryan's brief: apex ~6.5–9 m, 1.8–2.4 s in the air, lands 0.5–3 m inside the baseline.
     Reality check: in a vacuum a ball rising from ~1 m to an apex H and falling to the court takes
     √(2(H − 1)/g) + √(2H/g): 2.2 s for H = 6.5 m, 2.6 s for H = 9 m. Our times are ~5–12 % shorter. Two real
     effects point the same way: topspin presses the ball down (Magnus), and a slow lob loses little to drag. So the
     shortening is strongest on the topspin lob and smallest on the floated defensive lob. The window keeps a lob slow
     enough to read and short enough that the rally doesn't stall.
       kind        apex (m)    in the air (s)  lands inside the baseline (m)    why
       topspin     6.5–7.2     1.80–2.00       0.5–2.0                           offensive: hit from a set position over a
                                                                                 net-rusher; low enough that he can't get back, dips hard, deep
       normal      7.3–8.2     2.00–2.25       1.0–2.8                           the ordinary lob
       defensive   8.2–9.0     2.25–2.40       1.5–3.0                           from a stretch or deep behind the baseline: as
                                                                                 high and slow as the window allows to buy time to recover; aimed
                                                                                 safely away from the lines
       short       5.5–6.5     1.70–1.90       lands in the service box (≤ 6.2 m from the net)
                                                                                 a mishit lob (poorly set, or from a stretch): the sitter a smash
                                                                                 punishes. It is outside the brief's window on purpose: a bad lob
                                                                                 has to be visibly bad.
     shortK: chance a lob falls short = shortK × (1 − q) (q = 0..1 how set the hitter was), × 1.6 from a stretch.
     After the bounce (t2 = time from the bounce to the planned contact, cy = how deep that contact is, up = bounce size):
     a topspin lob kicks on fast and lower; a floated lob sits up. */
  const FLIGHT = {
    topspin:   { apex: [6.5, 7.2], t: [1.80, 2.00], inside: [0.5, 2.0], up: 1.10, t2: 0.80, cy: [13.4, 14.8] },
    normal:    { apex: [7.3, 8.2], t: [2.00, 2.25], inside: [1.0, 2.8], up: 1.25, t2: 1.00, cy: [12.8, 14.2] },
    defensive: { apex: [8.2, 9.0], t: [2.25, 2.40], inside: [1.5, 3.0], up: 1.35, t2: 1.05, cy: [12.6, 13.8] },
    short:     { apex: [5.5, 6.5], t: [1.70, 1.90], box: [3.4, 6.2], up: 1.25, t2: 0.95, carry: [3.5, 5.0] },
  };
  const SHORT_K = 0.30;                                   // GAME-DESIGN (see above)
  const BASE = 11.885;                                    // baseline, m from the net (ITF court)

  function arcFor(apex, z0) { const H = Math.max(apex, z0 + 0.1); return 2 * H - z0 + 2 * Math.sqrt(H * H - z0 * H); }

  /* o = { posture 0..1, stretch bool, q 0..1, fromZ, sign (+1/−1 = the receiver's half), aim {x,y}|null }.
     The kind: stretch or posture > 0.65 = defensive; posture < 0.3 = topspin (an attacking lob from a set spot);
     else normal. A short mishit can replace any of them. */
  function plan(o) {
    const z0 = Math.max(0.6, o.fromZ || 1), q = clamp(o.q ?? 1, 0, 1);
    let kind = o.stretch || o.posture > 0.65 ? "defensive" : o.posture < 0.3 ? "topspin" : "normal";
    if (!o.aim && Math.random() < SHORT_K * (1 - q) * (o.stretch ? 1.6 : 1)) kind = "short";
    const F = FLIGHT[kind], apex = rand(F.apex[0], F.apex[1]), t1 = rand(F.t[0], F.t[1]);
    let bx, by;
    if (o.aim) { bx = o.aim.x; by = o.aim.y; }
    else if (kind === "short") { bx = rand(-3.2, 3.2); by = o.sign * rand(F.box[0], F.box[1]); }
    else { bx = rand(-2.6, 2.6) * (kind === "defensive" ? 0.75 : 1); by = o.sign * (BASE - rand(F.inside[0], F.inside[1])); }
    const cy = kind === "short" ? by + o.sign * rand(F.carry[0], F.carry[1]) : o.sign * rand(F.cy[0], F.cy[1]);
    return { kind, bx, by, t1, apex, arc: arcFor(apex, z0), up: F.up, t2: F.t2, cy, endZ: kind === "topspin" ? 1.9 : 2.3 };
  }

  /* SMASH TIMING (GAME-DESIGN). The best smash is met at full stretch, the hand high and the ball a little in front:
     contact height near zi = 92 % of the overhead reach top, and the ball close (≤ 45 % of the reach away).
       s = 1 − |z − zi| / 0.8 − 1.2 × max(0, d/reach − 0.45)          (0..1)
     sweet: s ≥ 0.6 (≈ within ±0.3 m of the ideal height with the ball close). Early = the ball still above zi
     (reaching up), late = it has dropped (cramped, under the ball). */
  function smashTiming(o) {
    const zi = o.top * 0.92;
    const s = clamp(1 - Math.abs(o.z - zi) / 0.8 - 1.2 * Math.max(0, o.d / Math.max(0.3, o.reach) - 0.45), 0, 1);
    return { s, sweet: s >= 0.6, late: o.z < zi };
  }
  /* SMASH SPEED (GAME-DESIGN; Ryan: a well-timed smash ≥ 36 m/s). Pro smashes are reported around 150–200 km/h
     (42–56 m/s) off the racket; the game's ball speed is an average over the flight, so lower.
       sweet: 37 + 3 s + 0..2 + half the Strength bonus, never below 36
       else:  27 + 8 s + 0..2 + half the Strength bonus (a mistimed smash is a push: ~27–32 m/s)
     Tiredness takes off half of what it takes from a drive (legs 0.88..1 → 0.94..1): the smash is mostly arm. */
  function smashSpeed(o) {
    const tm = o.tm || { s: 0.7, sweet: true }, legs = 1 - 0.5 * (1 - (o.legs ?? 1));
    const v = (tm.sweet ? 37 + 3 * tm.s : 27 + 8 * tm.s) + rand(0, 2) + 0.5 * (o.bonus || 0);
    return tm.sweet ? Math.max(36, v * legs) : v * legs;
  }
  /* A sweet smash misses half as often as the shot table says; a mistimed one up to 2.2× (GAME-DESIGN). */
  const smashOutMul = tm => !tm ? 1 : tm.sweet ? 0.5 : 1 + 1.2 * (1 - tm.s);

  /* SMASH CAMERA.
     Default: a high OVER-THE-SHOULDER view, 5.5 m behind and 3.2 m above your player, a little to the side away from
     your racket arm. You see the ball, your own body under it, the landing ring at your feet and the far court you aim
     at, all at once. The view tilts up (horizon lower on screen) only as much as needed to keep the ball 12 % below the top,
     and pulls back when the ball and the landing ring can't both fit (below).
     First person (V, the same switch as the first-person serve): your eyes; the tilt follows the ball (the ball held a
     quarter down the screen), the horizon may drop below the screen while the ball is high, and in the last 0.5 s
     before contact the view tilts back so the far court returns for the aim.
     updateCamera eases every number (time constant 0.2 s), so the moves are smooth.
     o = { p, heightM, hand (+1 right, −1 left), ball, BH, F, ttc (s to contact, or null), fp, land (y of the landing spot on your side, near-court frame) } */
  const OTS = { back: 5.5, behindLand: 3.0, h: 3.2, side: 0.55, feet: 0.86, top: 0.12, tilt: 0.38 };   // GAME-DESIGN
  function smashCam(o) {
    const { p, ball, BH, F } = o;
    if (o.fp) {
      const h = o.heightM * 0.98, back = 0.85 - p.y, t = { back, h, x: p.x, anchor: null, hz: BH * 0.45 };
      if (ball) {
        const d = Math.max(1.2, ball.y + back), near = o.ttc == null ? 0 : smooth(1 - o.ttc / 0.5);
        const follow = BH * 0.25 - (h - ball.z) * F / d;               // the ball a quarter down the screen
        const cap = BH * (1.8 + (0.62 - 1.8) * near);                  // high ball: the horizon may leave the screen; contact: back
        t.hz = clamp(follow, BH * 0.45, cap);
      }
      return t;
    }
    // The camera stays at least 3 m behind the landing spot too, so a lob over your head (you at the net) keeps its ring in
    // view. Then it frames two things at once: the ball (at least 6 % below the top edge, 12 % when it can) and the ground
    // you need (your feet and the near edge of the landing ring, at most 97 % down). When a high ball and the ring don't fit,
    // the camera pulls back and up in 0.5 m steps (up to 8 m back, +0.35 m higher per metre) until they do: a wider
    // shot instead of losing either. updateCamera eases the steps.
    const back0 = Math.max(OTS.back - p.y, o.land != null ? OTS.behindLand - o.land : -99);
    let t = null;
    for (let e = 0; e <= 8; e += 0.5) {
      const back = back0 + e, h = OTS.h + 0.35 * e, dF = Math.max(1.2, back + p.y);
      const feetOff = h * F / dF, ringOff = o.land != null ? h * F / Math.max(1.2, o.land - RING.r0 + back) : 0;
      const base = BH * OTS.feet - feetOff;                         // your feet ~86 % down the screen
      const hi = BH * 0.97 - Math.max(feetOff, ringOff);            // the largest hz that keeps the ground in view
      let lo = -Infinity, want = base;
      if (ball) { const off = (h - ball.z) * F / Math.max(1.2, ball.y + back); lo = BH * 0.06 - off; want = Math.max(base, BH * OTS.top - off); }
      want = Math.min(want, base + BH * OTS.tilt);
      t = { back, h, x: p.x - (o.hand || 1) * OTS.side, anchor: null, hz: Math.max(lo, Math.min(want, hi)), pull: e };
      if (lo <= hi) break;
    }
    return t;
  }

  /* LANDING RING + DROP SHADOW (court layer, under the players). While a lob is in the air: a ring in the receiver's
     colour at the landing spot, 1.6 m wide when the lob is hit, tightening to the ball's size at the bounce: a
     countdown without text (also on phones: it is not text). A soft dark spot straight under the ball grows darker and a
     little larger as the ball falls (height reads from the gap between the ball and its spot).
     o = { b, proj, sh, ball, col, PX, ballR(pxProj, y) } */
  const RING = { r0: 1.6, a: 0.9, under: [0.10, 0.45] };   // GAME-DESIGN
  function lobInAir(sh) { return !!(sh && sh.type === "lob" && sh.t < sh.t1); }
  function ringPath(b, proj, x, y, rm, n) {
    b.beginPath();
    for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, s = proj(x + Math.cos(a) * rm, y + Math.sin(a) * rm); k ? b.lineTo(s.x, s.y) : b.moveTo(s.x, s.y); }
    b.closePath();
  }
  function drawGround(o) {
    if (!LobView.enabled || !lobInAir(o.sh) || !o.ball) return;
    const { b, proj, sh, ball, PX } = o, left = clamp(1 - sh.t / sh.t1, 0, 1);
    const ballM = 0.0335 * 2;                                          // a ball's diameter (ITF), the ring's final size
    const rm = ballM + (RING.r0 - ballM) * left;
    b.save();
    // the spot straight under the ball
    const g = proj(ball.x, ball.y), zr = clamp(ball.z / 9, 0, 1), rr = Math.max(PX, o.ballR(g, ball.y) * (1.6 - 0.5 * zr));
    b.fillStyle = `rgba(8,12,24,${(RING.under[1] - (RING.under[1] - RING.under[0]) * zr).toFixed(3)})`;
    b.beginPath(); b.ellipse(g.x, g.y, rr, rr * 0.45, 0, 0, Math.PI * 2); b.fill();
    // the landing ring: a dark under-stroke so it reads on clay, grass and hard, then the colour
    b.lineJoin = "round";
    ringPath(b, proj, sh.bounce.x, sh.bounce.y, rm, 28);
    b.globalAlpha = 0.22 + 0.25 * (1 - left); b.fillStyle = o.col; b.fill();
    b.globalAlpha = 0.55; b.strokeStyle = "#0b0f18"; b.lineWidth = 2.2 * PX; b.stroke();
    b.globalAlpha = RING.a; b.strokeStyle = o.col; b.lineWidth = 1.1 * PX; b.stroke();
    const c = proj(sh.bounce.x, sh.bounce.y);                          // the exact spot
    b.globalAlpha = 1; b.fillStyle = o.col; b.fillRect(c.x - PX / 2, c.y - PX / 2, PX, PX);
    b.restore();
  }

  /* BALL OUTLINE + TRAIL (drawn before the ball sprite). A 1 design-pixel dark rim so the optic-yellow ball never melts
     into a pale day sky, and under floodlights the rim still separates it from the bright stands; a short trail of the
     last 0.22 s of flight, dark-edged dots fading out (off under prefers-reduced-motion: the rim stays).
     o = { b, ball, proj, r, cx, cy, PX, AS, now, sh, reduced } */
  const TRAIL = { span: 0.22, step: 0.035 };              // GAME-DESIGN
  let hist = [], histShot = null;
  function drawBallMarks(o) {
    if (!LobView.enabled || !lobInAir(o.sh)) { hist = []; histShot = null; return false; }
    const { b, ball, proj, r, cx, cy, PX, now } = o;
    if (histShot !== o.sh) { hist = []; histShot = o.sh; }
    if (!hist.length || now - hist[0].t >= TRAIL.step) hist.unshift({ x: ball.x, y: ball.y, z: ball.z, t: now });
    while (hist.length && now - hist[hist.length - 1].t > TRAIL.span) hist.pop();
    if (!o.reduced) hist.forEach((h, k) => {
      if (!k) return;
      const s = proj(h.x, h.y, h.z), f = 1 - (now - h.t) / TRAIL.span; if (f <= 0) return;
      const rr = Math.max(0.6 * PX, r * (0.55 + 0.35 * f));
      b.fillStyle = `rgba(10,14,22,${(0.45 * f).toFixed(3)})`; b.beginPath(); b.arc(s.x, s.y, rr + 0.7 * PX, 0, Math.PI * 2); b.fill();
      b.fillStyle = `rgba(232,238,96,${(0.55 * f).toFixed(3)})`; b.beginPath(); b.arc(s.x, s.y, rr, 0, Math.PI * 2); b.fill();
    });
    b.fillStyle = "#11160c"; b.beginPath(); b.arc(cx, cy, r + PX, 0, Math.PI * 2); b.fill();   // the rim
    return true;
  }

  window.LobView = { FLIGHT, SHORT_K, OTS, RING, TRAIL, enabled: true, arcFor, plan, smashTiming, smashSpeed, smashOutMul,
                     smashCam, drawGround, drawBallMarks, lobInAir };
})();
