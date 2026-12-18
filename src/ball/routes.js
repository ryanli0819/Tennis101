/* SHOT ROUTES (HQ-20261129-003.GP.2, Ball Physicist). Owner: Ball Physicist. Design: design.md r2 (manager REVIEW-PASS, Kyle approved).
   Pure module, no DOM and no game globals: works as <script> (window.ShotRoutes) and in node (module.exports).
   The game wraps it as routesFor(ctx) / shotToTarget(route, q, err) in index.html; Controls Designer builds the input and cue.

   Frame (the game's): metres, x across (+x = the near player's right = screen right on every camera), y along the court,
   net at y = 0, near baseline y = −11.885, far half +y. ss = world-x sign of the side the racket head is on at contact.

   Labels: SOURCED (URL in design.md), MEASURED, ESTIMATED (reasoning in design.md), GAME-DESIGN. */
(function (root) {
  "use strict";
  const COURT = { L: 11.885, SGL: 4.115, SVC: 6.40 };          // SOURCED: ITF court (same values as index.html COURT)
  const MARGIN = { side: 0.70, base: 2.50, net: 3.0 };         // GAME-DESIGN: ONE margin rule, |x| ≤ SGL−0.70, 3.0 ≤ |y| ≤ L−2.50
  const DEEP_Y = 9.0, DEFEND_Y = 8.5;                          // GAME-DESIGN: deep targets (today's mean random depth 8.65, MEASURED)
  const CORNER = { base: 2.9, min: 2.45, max: 3.40 };          // GAME-DESIGN: corner = clamp(2.9 + aimBonus, 2.45, 3.40)
  const SHORT = { x: 3.2, y: 5.0 };                            // GAME-DESIGN: pull-short, fixed (no aimBonus: 3.7 would leave 0.415 m)
  const SLICE = { x: 2.4, y: 4.0 };                            // GAME-DESIGN: slice set, short like today's slice (2.0–4.8)
  const SHORT_SKILL = 12;                                      // GAME-DESIGN: the short angle needs Control ≥ 12
  /* STANDING JOINT HEIGHTS / stature (floor → landmark), for the high / low bands (design L11–L12, prototype r2).
     Cited from datasets/anatomy/player_anatomy.json @ 026796f (branch agent/anatomy-lab-20261129-002, HQ-20261129-002.RD.1);
     only the derived ratios are copied here, not the dataset. RD's rule: MEASURED ratios for the six medium-confidence players,
     the SOURCED population ratios otherwise (Drillis & Contini 1966 in Winter 2009, Fig. 4.1: shoulder 0.818, hip 0.530,
     knee 0.285, ankle 0.039), and ankle 0.039 for everyone. The knee ratio is floor→knee, so the ankle is already inside it
     and the r1 +0.10 m "ankle pad" is gone. Band edges (ratio × SOURCED heightM) are ESTIMATED from these ratios. */
  const JOINT_POP = { shoulder: 0.818, hip: 0.530, knee: 0.285, ankle: 0.039, label: "SOURCED Winter 2009 Fig 4.1" };
  const JOINT_MEASURED = {                                   // MEASURED (anatomy-lab, BlazePose, medium confidence) [shoulder, hip, knee]
    "alcaraz": [0.7983, 0.5139, 0.2931], "davidovich-fokina": [0.8163, 0.5139, 0.2880], "fritz": [0.8076, 0.5211, 0.2966],
    "kyrgios": [0.8118, 0.5079, 0.2843], "medvedev": [0.8049, 0.5155, 0.2922], "shelton": [0.8003, 0.5253, 0.2887] };
  function jointHeights(id, heightM) {
    const m = JOINT_MEASURED[id], r = m ? { shoulder: m[0], hip: m[1], knee: m[2] } : JOINT_POP;
    return { shoulderH: r.shoulder * heightM, hipH: r.hip * heightM, kneeH: r.knee * heightM, ankleH: JOINT_POP.ankle * heightM,
             label: m ? "MEASURED ratio (026796f) × SOURCED height" : "SOURCED population ratio × SOURCED height" };
  }
  const ANGLE_KEEP_DEG = 10;                                   // SOURCED (Brody BJSM 2006): "almost 10°" lateral margin; used as the angle-change limit
  const RISK_OUT = [0.6897, 0.9195, 1.4713];                   // GAME-DESIGN ratios 0.75:1:1.6, normalised so the neutral-set mean = 1.0000 (M3)
  const RISK_SD = [0.9, 1.0, 1.3];                             // GAME-DESIGN
  /* o0: the reference contact offset per side (m along the hitter's forward, + = in front of the body centre).
     MEASURED in step 0 (evidence/proto/step0.md): median contactOffset of well-set groundstrokes (balance ≥ 0.9, not
     stretched) over 500 seeded points on ecc5eba with the bot driver: fh 0.166 (n 240), bh 0.142 (n 224), all 0.159 (n 464).
     It is the GAME's contact point (set by the hit trigger, index.html 2374), not a body norm. Literature norms (RD.1
     body_limits.json, SOURCED Reid & Elliott 2002: 2HBH +0.40, 1HBH +0.59 fwd of the hip mid-point) are NOT applied,
     because the trigger has no per-stroke contact and the roster has no backhand-type field. If one is added,
     o0_1HBH = o0_bh + 0.19 (the SOURCED 1H − 2H difference). */
  const O0 = { fh: 0.166, bh: 0.142, label: "MEASURED step 0, bot-driven" };
  /* R_SWING: face angle change per metre of contact shift between strokes. ESTIMATED by RD.1 from Elliott 1989
     (0.16 rad over 0.17 m = 0.94 rad/m, effective radius 1.06 m; body_limits.json R2). It replaces r2's B.reach (≈1.5 m),
     which was outside the literature bracket 0.46–1.06 m. 0.46 m is the within-swing path radius and holds only over ±4 cm. */
  const R_SWING = { value: 1.06, label: "ESTIMATED (RD.1 R2, Elliott 1989)" };
  /* LAT0: median signed sideways contact distance (+ = forehand side) of the same well-set contacts, MEASURED in step 0:
     fh +0.355 (n 240), bh −0.362 (n 224). Used only to PREDICT ctx.contactLat at window open. */
  const LAT0 = { fh: 0.355, bh: -0.362 };
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const DIRS = ["left", "center", "right"];

  const cornerX = skill => Math.min(CORNER.max, Math.max(CORNER.min, CORNER.base + 0.05 * ((skill ?? 10) - 10)));   // aimBonus = 0.05·(control−10) (skills.js)
  /* signed horizontal angle (deg) from `from` to (tx, ty), + toward ss */
  const alpha = (from, tx, ty, ss) => Math.atan2(ss * (tx - from.x), Math.abs(ty - from.y)) * R2D;
  /* lane gaps at the actual targets (design L5, MEASURED geometry) */
  function gaps(from, corner, Y, ss, depth = DEEP_Y) {
    const ty = Y * depth, aMid = alpha(from, 0, ty, ss);
    return { gPull: aMid - alpha(from, -ss * corner, ty, ss), gPush: alpha(from, ss * corner, ty, ss) - aMid, aMid };
  }
  /* face yaw from timing (design L4, ESTIMATED rigid arc): + = face still toward ss (late) */
  const psiDeg = (contactOffset, rSwing = R_SWING.value, o0 = O0.fh) => ((o0 - contactOffset) / rSwing) * R2D;

  function dirOf(x, camSign = 1) { const v = x * camSign; return v < -0.5 ? "left" : v > 0.5 ? "right" : "center"; }

  /* ctx: {hitter, side, contactH, contactOffset, balance, handed, skill, from, contactLat, inDir, slice}
     env: {F: hitter forward (+1 near, −1 far), reach (m, BODY reach: the stretch rule only), shoulderH, kneeH (m),
           camSign (+1: player 0 on the near end), o0? (m, overrides the per-side O0), rSwing? (m, overrides R_SWING)} */
  function routesFor(ctx, env) {
    const F = env.F, Y = F;                                   // the receiver's half is the way the hitter faces
    const Rs = F * (ctx.handed === "L" ? -1 : 1);             // + = his forehand side in world x (index.html 2284)
    const ss = Rs * (ctx.side === "bh" ? -1 : 1);
    const from = ctx.from || { x: 0, y: -F * COURT.L };
    const reach = env.reach, o0 = env.o0 ?? (ctx.side === "bh" ? O0.bh : O0.fh), rSwing = env.rSwing ?? R_SWING.value;
    const corner = cornerX(ctx.skill);
    const psi = psiDeg(ctx.contactOffset ?? o0, rSwing, o0);
    const g = gaps(from, corner, Y, ss);
    const stretched = Math.hypot(ctx.contactLat || 0, (ctx.contactOffset ?? o0)) / reach > 0.8;   // the game's own stretch rule (2272–2273)
    const offBal = (ctx.balance ?? 1) < 0.5 || stretched;     // GAME-DESIGN (design L13)
    const high = env.shoulderH != null && ctx.contactH > env.shoulderH;          // ESTIMATED (L12)
    const low = env.kneeH != null && ctx.contactH < env.kneeH;                   // ESTIMATED (L12): below the knee (floor → knee)
    const slice = !!ctx.slice;
    // incoming-angle change (Brody L6): angle between the outgoing direction and the reverse of the incoming one
    const angleChange = (tx, ty) => {
      if (!ctx.inDir || !(ctx.inDir.x || ctx.inDir.y)) return 0;
      const ox = tx - from.x, oy = ty - from.y, n = Math.hypot(ox, oy), ix = -ctx.inDir.x, iy = -ctx.inDir.y, m = Math.hypot(ix, iy);
      return Math.acos(Math.max(-1, Math.min(1, (ox * ix + oy * iy) / (n * m)))) * R2D;
    };
    const lanes = [];
    const add = (lane, x, y, type, risk) => lanes.push({ lane, x, y, type, risk });
    if (slice) {
      add("pull", -ss * SLICE.x, Y * SLICE.y, "slice", 1); add(offBal ? "defend" : "middle", 0, Y * SLICE.y, "slice", 0); add("push", ss * SLICE.x, Y * SLICE.y, "slice", 1);
    } else {
      add("pull", -ss * corner, Y * DEEP_Y, "drive", 1);
      add(offBal ? "defend" : "middle", 0, Y * (offBal ? DEFEND_Y : DEEP_Y), "drive", 0);
      add("push", ss * corner, Y * DEEP_Y, "drive", 1);
      add("short", -ss * SHORT.x, Y * SHORT.y, "drive", 2);
    }
    const why = {}, dropR = (lane, r) => { drop.add(lane); (why[lane] = why[lane] || []).push(r); };
    const drop = new Set(), bump = (lane, n = 1) => { const r = lanes.find(l => l.lane === lane); if (r) r.risk = Math.min(2, r.risk + n); };
    // angle change > 10° on a deep corner → +1 (Brody L6)
    for (const l of lanes) if ((l.lane === "pull" || l.lane === "push") && angleChange(l.x, l.y) > ANGLE_KEEP_DEG) bump(l.lane);
    if (!slice && (ctx.skill ?? 10) < SHORT_SKILL) dropR("short", "skill");
    // timing (design r2 angle rule, per contact and per Control)
    if (psi > g.gPull) dropR("pull", "timing"); else if (psi > g.gPull / 2) bump("pull");
    if (psi > g.gPull / 2) dropR("short", "timing");
    if (-psi > g.gPush) dropR("push", "timing"); else if (-psi > g.gPush / 2) bump("push");
    if (!slice) {
      if (high) { dropR("short", "high"); bump("push"); }
      if (low) { dropR("push", "low"); dropR("short", "low"); }
    }
    if (offBal) {
      dropR("push", "balance"); dropR("short", "balance");
      const p = lanes.find(l => l.lane === "pull"); if (p) p.risk = angleChange(p.x, p.y) <= ANGLE_KEEP_DEG ? Math.max(1, p.risk) : 2;
    }
    /* BOTH SIDES, ALWAYS (Ryan, Dec 18: "I want to be able to choose to hit to both sides"). Pull and push are never taken away:
       a side that the timing, height or balance rule would drop stays at the highest risk and is marked `tough` (only the short
       angle can still drop out). The hard computer skips `tough` routes, so it plays as before; with fewer than two left, the
       natural side for the timing is `restored` (not tough), the old rule. */
    let restored = null;
    if (lanes.length - drop.size < 2) restored = psi >= 0 ? "push" : "pull";
    const keep = lanes.filter(l => !drop.has(l.lane) || l.lane !== "short");
    for (const l of keep) if (drop.has(l.lane)) { l.risk = 2; l.tough = l.lane !== restored; }
    const camSign = env.camSign ?? 1;
    const h = Math.abs(from.x) < 0.8 ? 0 : Math.sign(from.x) * ss;
    const label = l => {
      const base = l.lane === "middle" ? "MIDDLE" : l.lane === "defend" ? "DEFEND" : l.lane === "short" ? "SHORT ANGLE"
        : h === 0 ? (dirOf(l.x, camSign) === "left" ? "LEFT CORNER" : "RIGHT CORNER")
        : l.lane === "push" ? (h > 0 ? "DOWN THE LINE" : "INSIDE-OUT") : (h > 0 ? "CROSSCOURT" : "INSIDE-IN");
      return l.type === "slice" ? "SLICE " + base : base;
    };
    const out = keep.map(l => {
      const dir = dirOf(l.x, camSign), depth = Math.abs(l.y) >= 7 ? "deep" : "short";
      return { id: dir + "-" + depth, label: label(l), dir, target: { x: l.x, y: l.y }, type: l.type, risk: l.risk, lane: l.lane, tough: !!l.tough, hitter: ctx.hitter };
    });
    out.sort((a, b) => DIRS.indexOf(a.dir) - DIRS.indexOf(b.dir) || (a.id.endsWith("deep") ? 0 : 1) - (b.id.endsWith("deep") ? 0 : 1));
    /* diagnostics (not part of the contract; an array property, so JSON and Controls ignore it):
       which limits hit which lane (pull / push stay, as `tough`), and the natural side when fewer than two were easy */
    Object.defineProperty(out, "why", { value: { dropped: why, restored }, enumerable: false });
    return out;
  }

  /* Kyle: the route with dir "center" (lowest risk, then list order); with no center route, the lowest risk, then list order. */
  function defaultRoute(routes) {
    if (!routes || !routes.length) return null;
    const best = list => list.reduce((b, r) => (r.risk < b.risk ? r : b), list[0]);
    const c = routes.filter(r => r.dir === "center");
    return best(c.length ? c : routes);
  }

  /* Error model (design §4). rng is injectable for seeded tests. Returns the landing and whether it is out. */
  function sampleLanding(route, q, err, rng = Math.random, pOutGiven = null) {
    const risk = route.risk | 0, tx = route.target.x, ty = route.target.y, Y = Math.sign(ty) || 1;
    // pOutGiven: the game's own out chance (index.html shotOutChance, Ryan Nov 30: ~85% in to the corners for every pro);
    // without it, the original err × RISK_OUT[risk]. err still sets the scatter.
    const pOut = pOutGiven != null ? pOutGiven : Math.min(0.9, err * RISK_OUT[risk]);
    const sdLat = (0.30 + 2.0 * err + 0.40 * (1 - q)) * RISK_SD[risk];
    const sdDepth = (0.40 + 2.5 * err + 0.50 * (1 - q)) * RISK_SD[risk];
    const N = () => { const u = Math.max(1e-12, rng()), v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const U = (a, b) => a + rng() * (b - a);
    const XMAX = COURT.SGL - 0.05, YMIN = 0.3, YMAX = COURT.L - 0.05;
    const inside = (x, y) => Math.abs(x) <= XMAX && Math.abs(y) >= YMIN && Math.abs(y) <= YMAX && Math.sign(y) === Y;
    const out = rng() < pOut;
    if (!out) {
      let x = tx, y = ty;
      for (let k = 0; k < 5; k++) { x = tx + N() * sdLat; y = ty + N() * sdDepth; if (inside(x, y)) break; }
      x = Math.max(-XMAX, Math.min(XMAX, x));
      y = Y * Math.max(YMIN, Math.min(YMAX, Y * y));
      return { x, y, out: false, pOut, sdLat, sdDepth };
    }
    const latM = COURT.SGL - Math.abs(tx), depM = COURT.L - Math.abs(ty);
    if (latM < depM) {                                         // wide: today's wide range (index.html 2232)
      const y = Y * Math.max(YMIN, Math.min(YMAX, Y * (ty + N() * sdDepth)));
      return { x: (Math.sign(tx) || 1) * U(4.25, 5.0), y, out: true, pOut, sdLat, sdDepth };
    }
    const x = Math.max(-XMAX, Math.min(XMAX, tx + N() * sdLat));   // long: today's long range (2231)
    return { x, y: Y * U(12.2, 13.4), out: true, pOut, sdLat, sdDepth };
  }

  const API = { COURT, MARGIN, DEEP_Y, DEFEND_Y, CORNER, SHORT, SLICE, SHORT_SKILL, RISK_OUT, RISK_SD, O0, R_SWING, LAT0, ANGLE_KEEP_DEG,
                cornerX, alpha, gaps, psiDeg, dirOf, routesFor, defaultRoute, sampleLanding, JOINT_POP, JOINT_MEASURED, jointHeights };
  if (typeof module === "object" && module.exports) module.exports = API;
  root.ShotRoutes = API;
})(typeof window !== "undefined" ? window : globalThis);
