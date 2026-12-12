/* WALK-ON, built from film (Grokbot, Dec 7 2026; Ryan's Dec 1 ask "a court walk-on for each player after we have chosen the
   player", Dec 3 brief agents/grokbot/tasks/walkon-research.md). Replaces Claude's first try.
   Your own eyes from the corridor to the first ball, in the order the clips show (datasets/walkon/walkon.grok.json):
     tunnel -> emerge (crowd) -> wave -> bench (umpire already in the chair) -> coin toss at the net -> photo -> first ball
   The places, the per-venue corridor, light and colours, the ball kids and how they hold their hands come from
   src/walkon/walkon-data.js (each value names its clip and time, or says GAME-DESIGN).
   PIXELS (Ryan: "the pixels look bad"): the scene is painted at a fixed art resolution (the short side about 180 art
   pixels), only with whole-pixel rectangles (no anti-aliased paths, no alpha except dithered fades), then copied to the
   screen at a whole-number scale with smoothing off, so every art pixel is a crisp square on a phone and on a desktop.
   Skippable with any key or a tap (index.html). No text is drawn (KYL-21); a small pixel arrow in the corner says "skip".
   Pure module: index.html passes the two dressed pros, the venue and the look helpers; it throws on anything missing. */
(function (root) {
  const D = root.WalkOnData || (typeof require === "function" ? require("./walkon-data.js") : null);
  if (!D) throw new Error("WalkOn: src/walkon/walkon-data.js must load first");
  /* Body levels for the two pros' figures come from THE segment overrides step (src/body/segment-table.js, table r4 sha256 aed9d570...,
     HQ-20261207-001.PM.3 option B): knee, hip, shoulder from shank/thigh/trunk (SOURCED Winter 2009 Fig 4.1), eye level SOURCED
     (Winter, eye-to-ankle 0.897 H + ankle 0.039 H), upper arm 0.186 H (SOURCED). A pro missing from the table throws (no fallback).
     Officials, ball kids, guards and photographers are not pros and keep the block template (GAME-DESIGN). */
  const SEGT = root.BodySegments || (typeof require === "function" ? require("../body/segment-table.js") : null);
  if (!SEGT) throw new Error("WalkOn: src/body/segment-table.js (BodySegments) must load first");
  const FOREARM_H = 0.146;                           // SOURCED (Winter 2009 Fig 4.1), the stroke chain's forearm; not overridden by the table
  const { BEATS, T_END } = D;
  const ART = 180;                                   // art pixels on the short side of the screen (GAME-DESIGN)
  const EYE = 0.94;                                  // eye height = 94 % of the pro's height (the game's POV camera)

  /* ---------- timeline ---------- */
  const beatAt = t => { let b = BEATS[0].name; for (let i = 0; i < BEATS.length; i++) if (t >= BEATS[i].t0) b = BEATS[i].name; return b; };
  const beatStart = name => { for (const b of BEATS) if (b.name === name) return b.t0; throw new Error(`WalkOn: no beat "${name}"`); };
  const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  /* Your path on court (court metres, the game's frame: x across, y along the court, near baseline -11.885, net 0).
     [t, x, y, yaw°, look] yaw 0 = facing the far end, + = turning right; look 0 = level, + = eyes down, - = eyes up.
     Places are GAME-DESIGN (the game's own stadium has no players' door): the door behind your baseline, your chair beside
     the umpire's chair at the net (s1 02:31, s4 03:50: players go straight to the chairs at the umpire's chair). */
  const PATH = [
    [5.0, 3.6, -18.4, 0, 0], [6.4, 3.9, -15.6, 0, -0.04], [7.4, 4.3, -13.6, -14, -0.12], [9.0, 5.1, -9.6, -24, -0.16],
    [9.6, 5.5, -8.0, 0, 0], [11.2, 5.9, -2.6, 40, 0.30], [12.6, 5.9, -2.4, 70, 0.55],
    [13.4, 3.4, -2.0, -20, 0.05], [14.0, 0.9, -1.7, -27, 0.02], [15.2, 0.9, -1.7, -27, 0.02],
    [15.8, 0.9, -1.7, -80, 0.0], [16.9, 0.9, -1.7, -90, 0.0],
    [17.6, 1.0, -2.8, -180, 0.0], [19.0, 0.6, -10.8, -180, 0.02], [T_END, 0.6, -10.8, -180, 0.04],
  ];
  function pathAt(t, out) {
    let a = PATH[0], c = PATH[0];
    if (t > PATH[0][0]) { c = PATH[PATH.length - 1]; for (let i = 1; i < PATH.length; i++) if (t <= PATH[i][0]) { a = PATH[i - 1]; c = PATH[i]; break; } }
    const u = a === c ? 0 : ease((t - a[0]) / (c[0] - a[0]));
    out.x = lerp(a[1], c[1], u); out.y = lerp(a[2], c[2], u); out.yaw = lerp(a[3], c[3], u) * Math.PI / 180; out.look = lerp(a[4], c[4], u);
    out.moving = a !== c && Math.hypot(c[1] - a[1], c[2] - a[2]) > 0.3 && t < c[0];
    return out;
  }
  // The other pro: from his chair across the net to the coin toss, then off to his baseline (GAME-DESIGN places).
  const OPP = [[5.0, -6.0, 9.0], [9.6, -6.0, 2.2], [12.6, -6.0, 2.2], [14.0, -0.5, 1.2], [16.9, -0.5, 1.2], [19.0, -0.6, 11.0], [T_END, -0.6, 11.0]];
  function oppAt(t, out) {
    let a = OPP[0], c = OPP[0];
    if (t > OPP[0][0]) { c = OPP[OPP.length - 1]; for (let i = 1; i < OPP.length; i++) if (t <= OPP[i][0]) { a = OPP[i - 1]; c = OPP[i]; break; } }
    const u = a === c ? 0 : ease((t - a[0]) / (c[0] - a[0]));
    out.x = lerp(a[1], c[1], u); out.y = lerp(a[2], c[2], u); out.moving = a !== c && t < c[0] && Math.hypot(c[1] - a[1], c[2] - a[2]) > 0.3;
    return out;
  }
  const PLACES = { umpChair: [6.9, 0.0], myChair: [6.3, -2.0], oppChair: [-6.3, 2.0], umpNet: [0.0, -0.2], guest: [-1.3, -0.3], child: [-0.8, -0.4],
                   photog: [-4.2, -1.0], feedKid: [1.5, -13.9], wallKids: [[7.4, -4.0], [7.4, -6.5]] };   // GAME-DESIGN
  const FEED = { up: 17.9, go: 19.3, bounce: 19.75, catch: 20.15 };   // ball kid: arm up at 17.9, the bounce feed at 19.3 (GAME-DESIGN times)
  const COIN = { up: 13.6, top: 14.05, down: 14.5 };
  const DOOR_T = 5.0, FLASH_IN = 4.6;                                 // the light at the door: a dithered white-out, then the bowl

  let cfg = null;                                     // the config of the walk-on being drawn (set by render)
  function create() {
    let t = 0, on = false, onEnd = null, conf = null;
    const w = {
      T_END, BEATS,
      active: () => on,
      time: () => t,
      beat: () => beatAt(t),
      config: () => conf,
      /* start(done, c): c = { you, opp, venue, session, look(P) -> { skin, hair: [base, shadow, hi], L, racket }, still }.
         Everything is checked here, so a missing key throws before anything is drawn. */
      start(done, c) {
        if (typeof done !== "function") throw new Error("WalkOn.start: done must be a function");
        conf = prepare(c); t = 0; on = true; onEnd = done;
        if (root.WalkOnScene) root.WalkOnScene.begin(conf);
      },
      skip() { if (!on) return; on = false; if (root.WalkOnScene) root.WalkOnScene.finish(); const f = onEnd; onEnd = null; f(); },
      step(dt) { if (!on) return false; t += dt; if (t >= T_END) { w.skip(); return false; } return true; },
      /* Dec 9 (Ryan: "way too inaccurate"): with src/walkon/walkon-scene.js loaded, the walk-on is drawn by the match's own
         renderer (TV shots, the real faces, kits and stadium); this module keeps the timeline, the checks and the data.
         The block renderer below stays for the tests that load walkon.js alone. */
      draw(ctx, backW, backH) { if (!on) return; if (root.WalkOnScene) root.WalkOnScene.render(t, conf, ctx); else render(ctx, backW, backH, t, conf); },
    };
    return w;
  }

  function need(o, k, where) { if (o == null || o[k] === undefined || o[k] === null) throw new Error(`WalkOn: missing ${where}.${k}`); return o[k]; }
  function lookFor(c, P, who) {
    const lk = c.look(P);
    for (const k of ["skin", "hair", "L", "racket"]) need(lk, k, `${who} look`);
    for (const k of ["shirt", "shorts"]) need(P, k, who);
    return { P, lk, carry: D.carry(P.id), lefty: !!need(P, "lefty", who) === true, heightM: need(P, "heightM", who), lv: levelsOf(P.id) };
  }
  /* the pro's figure levels in the figure's 21.4 body units (shoes to top of the hair = H), computed ONCE per walk-on (prepare), never per frame */
  function levelsOf(id) {
    const w = SEGT.walkOf(id), U = 21.4;
    return Object.freeze({ hip: w.hip * U, shoulder: w.shoulder * U, eye: w.eye * U, top: w.top * U, arm: (w.upperArm + FOREARM_H) * U, headScale: (w.top - w.shoulder) * U / 4.1 });
  }
  function prepare(c) {
    for (const k of ["you", "opp", "venue", "session", "look"]) need(c, k, "walk-on config");
    const v = D.venue(c.venue, c.session);
    for (const k of ["tunnel", "escort", "bowl", "ballKids", "umpire", "guests", "feed"]) need(v, k, `venue ${c.venue}`);
    return { venue: c.venue, session: c.session, v, you: lookFor(c, c.you, "you"), opp: lookFor(c, c.opp, "opp"), still: !!c.still };
  }

  /* ---------- art buffer, palette helpers ---------- */
  let art = null, g = null, AW = 0, AH = 0, K = 1, crowdTex = null, crowdKey = "", dither = null, cam = { x: 0, y: 0, yaw: 0, look: 0, moving: false }, opp = { x: 0, y: 0, moving: false };
  const F = () => Math.min(AW, AH) * 0.95;            // focal length in art pixels (the short side, so a phone held upright still sees the court)
  function ensure(backW, backH) {
    const k = Math.max(1, Math.floor(Math.min(backW, backH) / ART)), w = Math.ceil(backW / k), h = Math.ceil(backH / k);
    if (art && w === AW && h === AH && k === K) return;
    K = k; AW = w; AH = h;
    if (!art) { art = (typeof OffscreenCanvas !== "undefined") ? new OffscreenCanvas(w, h) : document.createElement("canvas"); }
    art.width = w; art.height = h; g = art.getContext("2d"); g.imageSmoothingEnabled = false;
    if (!dither) makeDither();
  }
  function R(x, y, w, h, c) { const X = Math.round(x), Y = Math.round(y), W = Math.round(x + w) - X, H = Math.round(y + h) - Y; if (W > 0 && H > 0) { g.fillStyle = c; g.fillRect(X, Y, W, H); } }
  function shade(hex, a) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    if (a >= 0) { r += (255 - r) * a; gg += (255 - gg) * a; b += (255 - b) * a; } else { r *= 1 + a; gg *= 1 + a; b *= 1 + a; }
    return "#" + ((1 << 24) | (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(b)).toString(16).slice(1);
  }
  const shadeCache = new Map();
  const sh = (hex, a) => { const key = hex + a; let v = shadeCache.get(key); if (!v) { v = shade(hex, a); shadeCache.set(key, v); } return v; };
  /* Dithered fades: 16 Bayer 4x4 patterns, built once. level 0..16 of colour c over the frame. */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function makeDither() {
    dither = { black: [], white: [] };
    for (const [key, col] of [["black", "#050a16"], ["white", "#fffdf4"]]) for (let lv = 0; lv <= 16; lv++) {
      const c = (typeof OffscreenCanvas !== "undefined") ? new OffscreenCanvas(4, 4) : document.createElement("canvas"); c.width = c.height = 4;
      const x = c.getContext("2d"); x.fillStyle = col;
      for (let i = 0; i < 16; i++) if (BAYER[i] < lv) x.fillRect(i % 4, i >> 2, 1, 1);
      dither[key].push(c);
    }
  }
  function fade(key, amount) {                        // amount 0..1
    const lv = Math.max(0, Math.min(16, Math.round(amount * 16))); if (!lv) return;
    if (lv === 16) { g.fillStyle = key === "black" ? "#050a16" : "#fffdf4"; g.fillRect(0, 0, AW, AH); return; }
    const pat = dither[key][lv]; if (!pat.pattern) pat.pattern = g.createPattern(pat, "repeat");
    g.fillStyle = pat.pattern; g.fillRect(0, 0, AW, AH);
  }
  /* Scanline fill of a convex polygon (pts flat [x0,y0,x1,y1,...]), whole rows only: crisp edges, no anti-aliasing. */
  const SPAN = { lo: new Float32Array(1024), hi: new Float32Array(1024) };
  function fillPoly(pts, n, col) {
    let y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) { const y = pts[2 * i + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    y0 = Math.max(0, Math.ceil(y0 - 0.5)); y1 = Math.min(AH - 1, Math.floor(y1 - 0.5)); if (y1 < y0) return;
    g.fillStyle = col;
    for (let y = y0; y <= y1; y++) {
      const yc = y + 0.5; let lo = 1e9, hi = -1e9;
      for (let i = 0; i < n; i++) {
        const ax = pts[2 * i], ay = pts[2 * i + 1], j = (i + 1) % n, bx = pts[2 * j], by = pts[2 * j + 1];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) { const x = ax + (yc - ay) / (by - ay) * (bx - ax); if (x < lo) lo = x; if (x > hi) hi = x; }
      }
      if (hi > lo) { const a = Math.round(lo), b = Math.round(hi); if (b > a) g.fillRect(a, y, b - a, 1); }
    }
  }

  /* ---------- the camera (court and corridor share it) ---------- */
  const P3 = { x: 0, y: 0, z: 0, s: 0 };
  let HY = 0, VX = 0, eyeZ = 1.7;
  function proj(X, Y, Z, out) {                       // world (x, y, z) -> art pixels; z <= 0.05 m in front = behind you
    const dx = X - cam.x, dy = Y - cam.y, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
    const lz = dx * sy + dy * cy, lx = dx * cy - dy * sy;
    out.z = lz; if (lz < 0.05) { out.s = 0; return out; }
    const f = F(); out.s = f / lz; out.x = VX + lx * out.s; out.y = HY + (eyeZ - Z) * out.s; return out;
  }
  /* A flat quad on the ground or a wall, clipped at the near plane, filled by rows. corners: 4 x [x, y, z]. */
  const CL = new Float32Array(32), CP = new Float32Array(32);
  function quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, col) {
    const W3 = [ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz];
    let n = 0; const sy = Math.sin(cam.yaw), cy0 = Math.cos(cam.yaw);
    for (let i = 0; i < 4; i++) {                      // camera space (lx, lz, z), then clip lz >= 0.1
      const j = (i + 1) % 4, X1 = W3[3 * i] - cam.x, Y1 = W3[3 * i + 1] - cam.y, X2 = W3[3 * j] - cam.x, Y2 = W3[3 * j + 1] - cam.y;
      const z1 = X1 * sy + Y1 * cy0, l1 = X1 * cy0 - Y1 * sy, z2 = X2 * sy + Y2 * cy0, l2 = X2 * cy0 - Y2 * sy, h1 = W3[3 * i + 2], h2 = W3[3 * j + 2];
      const in1 = z1 >= 0.1, in2 = z2 >= 0.1;
      if (in1) { CL[3 * n] = l1; CL[3 * n + 1] = z1; CL[3 * n + 2] = h1; n++; }
      if (in1 !== in2) { const u = (0.1 - z1) / (z2 - z1); CL[3 * n] = l1 + (l2 - l1) * u; CL[3 * n + 1] = 0.1; CL[3 * n + 2] = h1 + (h2 - h1) * u; n++; }
    }
    if (n < 3) return;
    const f = F();
    for (let i = 0; i < n; i++) { const s = f / CL[3 * i + 1]; CP[2 * i] = VX + CL[3 * i] * s; CP[2 * i + 1] = HY + (eyeZ - CL[3 * i + 2]) * s; }
    fillPoly(CP, n, col);
  }
  function seg(x1, y1, x2, y2, col) {                 // a 1-art-pixel line on the ground (court lines), stepped by whole pixels
    const a = proj(x1, y1, 0, { x: 0, y: 0, z: 0, s: 0 }), b = proj(x2, y2, 0, { x: 0, y: 0, z: 0, s: 0 });
    let ax = x1, ay = y1, bx = x2, by = y2;
    if (a.z < 0.1 && b.z < 0.1) return;
    if (a.z < 0.1 || b.z < 0.1) {                      // clip to the near plane along the segment
      const u = (0.1 - a.z) / (b.z - a.z);
      if (a.z < 0.1) { ax = x1 + (x2 - x1) * u; ay = y1 + (y2 - y1) * u; proj(ax, ay, 0, a); } else { bx = x1 + (x2 - x1) * u; by = y1 + (y2 - y1) * u; proj(bx, by, 0, b); }
    }
    let X0 = Math.round(a.x), Y0 = Math.round(a.y); const X1 = Math.round(b.x), Y1 = Math.round(b.y);
    const ddx = Math.abs(X1 - X0), ddy = -Math.abs(Y1 - Y0), sx = X0 < X1 ? 1 : -1, sy = Y0 < Y1 ? 1 : -1; let err = ddx + ddy, guard = 4000;
    g.fillStyle = col;
    while (guard--) {
      if (X0 >= 0 && X0 < AW && Y0 >= 0 && Y0 < AH) g.fillRect(X0, Y0, 1, 1);
      if (X0 === X1 && Y0 === Y1) break;
      const e2 = 2 * err; if (e2 >= ddy) { err += ddy; X0 += sx; } if (e2 <= ddx) { err += ddx; Y0 += sy; }
    }
  }

  /* ---------- figures (billboards in the world) ----------
     21.4 body units from the shoes to the top of the hair (the start page's lineup figure), drawn with whole-pixel blocks.
     spec: { h (m), skin, hair, shirt, shorts | trousers, shoes, stripe, L (look), pose, bag, bagCol, racket, armUp, wave, t } */
  const FP = { x: 0, y: 0, z: 0, s: 0 };
  function figure(X, Y, sp) {
    proj(X, Y, 0, FP); if (!FP.s) return;
    const u = sp.h / 21.4 * FP.s; if (u < 0.12) return;
    const cx = FP.x, base = FP.y;
    const B = (x, y, w, h, c) => R(cx + x * u, base - (y + h) * u, Math.max(1, w * u), Math.max(1, h * u), c);
    const step = sp.walk ? Math.sin(sp.t * 11) : 0;
    const legs = sp.trousers || sp.skin, lower = sp.trousers ? sp.trousers : sp.shorts;
    if (sp.pose === "seated") {                       // umpire on the chair: knees forward, feet on the rung
      B(-1.6, 6, 3.2, 3, lower); B(-1.4, 3, 1.1, 3, legs); B(0.4, 3, 1.1, 3, legs); B(-1.6, 2.4, 1.4, 0.8, sp.shoes); B(0.3, 2.4, 1.4, 0.8, sp.shoes);
    } else if (sp.pose === "crouch") {                // photographer down on one knee
      B(-1.8, 0, 1.6, 1, sp.shoes); B(-1.6, 1, 1.2, 4, legs); B(0.4, 0, 1.4, 4, legs); B(-1.8, 4, 3.6, 2.4, lower);
    } else {
      const lv = sp.lv, legH = lv ? lv.hip - 3.2 - 1 + 0.2 : 5.4, shortsY = lv ? lv.hip - 3.2 : 6.2;   // pros: shorts (3.2 units, GAME-DESIGN) end at the SOURCED hip level
      B(-1.6 + step * 0.4, 0, 1.4, 1, sp.shoes); B(0.3 - step * 0.4, 0, 1.4, 1, sp.shoes);
      B(-1.3 + step * 0.3, 1, 1.1, legH, legs); B(0.3 - step * 0.3, 1, 1.1, legH, legs);
      B(-1.8, shortsY, 3.6, 3.2, lower);
    }
    const lv = sp.pose === "crouch" || sp.pose === "seated" ? null : sp.lv;
    const top = sp.pose === "crouch" ? 6.2 : sp.pose === "seated" ? 9 : lv ? lv.hip : 9.2, torso = lv ? lv.shoulder - lv.hip : 5.4;
    const arm = lv ? lv.arm : torso, armUpL = lv ? lv.arm : 5.6;     // hanging sleeve length (shoulder to wrist) and a raised arm
    B(-2.2, top, 4.4, torso, sp.shirt);
    if (sp.stripe && sp.stripe !== sp.shirt) for (let k = 1; k < 5; k += 2) B(-2.2, top + k * 1.0, 4.4, 0.5, sp.stripe);   // striped kit (Wimbledon BBGs)
    if (sp.lapel) B(-0.5, top + 2.6, 1.0, torso - 2.6, sp.lapel);                                                              // shirt under a blazer
    // arms: hang, or one straight up (ball kid feeding, s13/s14), or waving, or forward (holding a camera / the coin)
    const sl = sp.sleeveless ? sp.skin : sp.shirt;
    const armL = sp.armUp === "left" || sp.wave === "left", armR = sp.armUp === "right" || sp.wave === "right";
    if (sp.pose === "camera") { B(-3.0, top + 2.4, 6.0, 1.2, sl); B(-1.6, top + 3.2, 3.2, 2.4, "#16161a"); B(-0.6, top + 3.8, 1.2, 1.2, "#4a6a8a"); }
    else {
      const shY = top + torso, wr = shY - arm;          // shoulder level and the hanging wrist level
      if (armL) { const wv = sp.wave === "left" ? Math.sin(sp.t * 9) * 0.6 : 0; B(-3.2 + wv, shY - 0.4, 1.0, armUpL, sl); B(-3.4 + wv, shY + armUpL - 0.6, 1.4, 1.4, sp.skin);
                  if (sp.armUp === "left") ball(cx + (-2.7) * u, base - (shY + armUpL + 1.6) * u, u); }
      else B(-3.1, wr + 0.6, 0.9, arm - 0.6, sl), B(-3.1, wr - 0.6, 0.9, 1.2, sp.skin);
      if (armR) { const wv = sp.wave === "right" ? Math.sin(sp.t * 9) * 0.6 : 0; B(2.2 + wv, shY - 0.4, 1.0, armUpL, sl); B(2.0 + wv, shY + armUpL - 0.6, 1.4, 1.4, sp.skin);
                  if (sp.armUp === "right") ball(cx + 2.7 * u, base - (shY + armUpL + 1.6) * u, u); }
      else B(2.2, wr + 0.6, 0.9, arm - 0.6, sl), B(2.2, wr - 0.6, 0.9, 1.2, sp.skin);
      if (sp.other === "front" && sp.armUp) B(-0.6, top + 0.4, 1.2, 1.2, "#d8ee4c");          // other hand in front of the hip, showing a ball (s13)
    }
    if (sp.bag) {                                      // racket bag on one shoulder: strap across, bag at the hip, handles out the top
      const sd = sp.bag === "right" ? 1 : -1;        // the figure faces you: his right is your left
      const bx = -sd * 2.4;
      B(bx - 1.3, top - 0.4, 2.6, 4.6, sp.bagCol); B(bx - 1.3, top + 3.6, 2.6, 0.6, sh(sp.bagCol, 0.25));
      B(bx - 0.4, top + 4.2, 0.8, 1.6, sp.racket ? sp.racket.frame : "#1d1d22");
      for (let k = 0; k < 4; k++) B(-sd * (1.6 - k * 0.9) - 0.4, top + torso - 0.6 - k * 1.2, 0.9, 0.9, "#141418");
    }
    if (sp.coin) B(1.8, top + torso + 1.0, 0.9, 0.9, "#e8d27a");
    // head and hair from the pro's look (lookOf in index.html) or a plain head for officials and kids
    const hy0 = top + torso, hs = lv ? lv.headScale : 1;            // pros: the head fills shoulder level to H (SOURCED levels), scaled once
    B(-0.4, hy0, 0.8, 0.6 * hs, sp.skin);                                   // neck
    B(-1.5, hy0 + 0.5 * hs, 3.0, (3.2) * hs, sp.skin);                             // face
    const L = sp.L || {}, hr = sp.hair[0], hrD = sp.hair[1], hrL = sp.hair[2];
    if (L.long) { B(-1.8, hy0 + 0.9 * hs, 0.6, (2.8) * hs, hrD); B(1.2, hy0 + 0.9 * hs, 0.6, (2.8) * hs, hrD); }
    B(-1.6, hy0 + 3.1 * hs, 3.2, (1.0) * hs, hr);
    if (L.curly) { B(-1.8, hy0 + 3.5 * hs, 0.6, (0.6) * hs, hrL); B(-0.2, hy0 + 3.9 * hs, 0.6, (0.5) * hs, hrL); B(1.2, hy0 + 3.5 * hs, 0.6, (0.6) * hs, hrL); }
    if (L.beard) B(-1.3, hy0 + 0.5 * hs, 2.6, (1.1) * hs, hrD);
    if (u > 0.9) { const ey = lv ? lv.eye - 0.225 : hy0 + 2.0; B(-0.9, ey, 0.45, 0.45, "#1a1410"); B(0.45, ey, 0.45, 0.45, "#1a1410"); }   // pros: eyes centred on the SOURCED eye level   // eyes when close
    if (L.band) B(-1.6, hy0 + 2.8 * hs, 3.2, (L.thick ? 0.6 : 0.4) * hs, L.band);
    if (L.cap) { const cc = sp.cap || "#f2f2ef"; B(-1.7, hy0 + 3.0 * hs, 3.4, (1.2) * hs, cc); B(L.cap === "back" ? -2.4 : -2.2, hy0 + 3.0 * hs, 4.4, (0.4) * hs, sh(cc, -0.2));
                 if (L.flare) { B(-2.1, hy0 + 2.2 * hs, 0.5, (0.8) * hs, hr); B(1.6, hy0 + 2.2 * hs, 0.5, (0.8) * hs, hr); } }
  }
  function ball(x, y, u) { const r = Math.max(1, Math.round(u * 0.7)); R(x - r, y - r, 2 * r, 2 * r, "#d8ee4c"); if (r > 1) R(x - r, y - r, r, 1, "#f2ff9a"); }

  /* ---------- the bowl: one raycast column per art pixel (stands, wall, ground), crisp and cheap ---------- */
  function buildCrowd(v, sess) {
    const key = cfgKey; if (crowdTex && crowdKey === key) return;
    crowdKey = key;
    const W = 512, H = 64, b = v.bowl;
    const mk = () => { const c = (typeof OffscreenCanvas !== "undefined") ? new OffscreenCanvas(W, H) : document.createElement("canvas"); c.width = W; c.height = H; return c; };
    crowdTex = [mk(), mk()];
    for (let pass = 0; pass < 2; pass++) {
      const x = crowdTex[pass].getContext("2d");
      x.fillStyle = sh(b.roof, -0.15); x.fillRect(0, 0, W, H);
      for (let row = 0; row < 20; row++) {
        const y = 3 + row * 3;
        x.fillStyle = sh(b.roof, -0.35 + row * 0.01); x.fillRect(0, y + 3, W, 1);   // tier step
        for (let i = 0; i < W; i += 2) {
          const hsh = ((i * 73856093) ^ (row * 19349663) ^ 0x5bd1e995) >>> 0;
          if (hsh % 23 === 0 && row % 5 === 2) continue;                          // an empty seat now and then (aisle)
          const shirt = mix(b.crowd[hsh % b.crowd.length], b.roof, 0.3 + row * 0.01), skin = ["#e1b48b", "#c99a72", "#f0c9a2", "#8a5a3c", "#5a3a2a"][(hsh >> 5) % 5];
          const up = pass === 1 && (hsh >> 9) % 3 === 0;                           // applause frame: some arms up
          x.fillStyle = shirt; x.fillRect(i, y + 1, 2, 2);
          x.fillStyle = skin; x.fillRect(i, y, 1, 1);
          if (up) x.fillRect(i + 1, y - 1, 1, 1);
        }
      }
      if (b.lights) for (let i = 8; i < W; i += 32) { x.fillStyle = "#fff6c8"; x.fillRect(i, 0, 4, 2); }   // floodlights along the roof (night)
    }
  }
  let cfgKey = "";
  function mix(a, b, u) {                              // blend two #rrggbb colours (built once into the crowd texture)
    const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = k => Math.round(((A >> k) & 255) * (1 - u) + ((B >> k) & 255) * u);
    return "#" + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
  }
  const XW = 9.6, YW = 19.0;                          // the walls around the court (GAME-DESIGN, the game's stadium a0/b0 scale)
  function drawBowl(v, t) {
    const b = v.bowl, f = F();
    g.fillStyle = b.sky; g.fillRect(0, 0, AW, AH);
    const tex = crowdTex[(!cfg.still && t > 6.0 && t < 10.2 && (t * 4 | 0) % 2) ? 1 : 0];
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
    for (let col = 0; col < AW; col++) {
      const lx = (col + 0.5 - VX) / f;                 // ray in camera space (lx, 1), then world
      const rx = cy * lx + sy, ry = -sy * lx + cy;      // world direction for lz = 1
      let tt = 1e9;
      if (rx > 1e-6) tt = Math.min(tt, (XW - cam.x) / rx); else if (rx < -1e-6) tt = Math.min(tt, (-XW - cam.x) / rx);
      if (ry > 1e-6) tt = Math.min(tt, (YW - cam.y) / ry); else if (ry < -1e-6) tt = Math.min(tt, (-YW - cam.y) / ry);
      const lz = Math.max(0.2, tt);                    // depth along the view axis for this column
      const wallBot = HY + eyeZ * f / lz, wallTop = HY + (eyeZ - 1.2) * f / lz;
      const standTop = HY + (eyeZ - 10) * f / (lz + 9), roofTop = standTop - Math.max(2, 1.2 * f / (lz + 9));
      const ang = Math.atan2(rx, ry), u = ((ang / (2 * Math.PI) + 1) * 512 * 2) % 512 | 0;
      const st = Math.round(standTop), wt = Math.round(wallTop), wb = Math.round(wallBot);
      g.fillStyle = b.roof; g.fillRect(col, Math.round(roofTop), 1, st - Math.round(roofTop));
      if (wt > st) g.drawImage(tex, u, 0, 1, 64, col, st, 1, wt - st);
      g.fillStyle = b.wall; g.fillRect(col, wt, 1, Math.max(1, wb - wt));
      g.fillStyle = b.surround; g.fillRect(col, wb, 1, AH - wb);
    }
    if (b.lights) { g.fillStyle = sh(b.sky, 0.06); g.fillRect(0, 0, AW, 1); }
    // the court: stripes on grass (two greens), one colour on clay and hard; lines on top
    const L = 11.885, DB = 5.485, SG = 4.115, SV = 6.4;
    if (b.court !== b.surround || b.courtB !== b.court) {
      const n = 12;
      for (let i = 0; i < n; i++) { const y0 = -L - 3 + i * (2 * L + 6) / n, y1 = y0 + (2 * L + 6) / n; quad(-DB - 2.5, y0, 0, DB + 2.5, y0, 0, DB + 2.5, y1, 0, -DB - 2.5, y1, 0, i % 2 ? b.court : b.courtB); }
    }
    if (b.surround !== b.court) quad(-DB, -L, 0, DB, -L, 0, DB, L, 0, -DB, L, 0, b.court);
    const lc = "#f4f6f8";
    seg(-DB, -L, DB, -L, lc); seg(-DB, L, DB, L, lc); seg(-DB, -L, -DB, L, lc); seg(DB, -L, DB, L, lc);
    seg(-SG, -L, -SG, L, lc); seg(SG, -L, SG, L, lc); seg(-SG, -SV, SG, -SV, lc); seg(-SG, SV, SG, SV, lc); seg(0, -SV, 0, SV, lc);
    seg(0, -L, 0, -L + 0.15, lc); seg(0, L, 0, L - 0.15, lc);
  }
  function drawNet() {
    const a = { x: 0, y: 0, z: 0, s: 0 };
    // posts, mesh (dithered dark rows), white tape
    for (let k = -1; k <= 1; k += 2) { proj(k * 6.4, 0, 0, a); if (a.s) { const top = { x: 0, y: 0, z: 0, s: 0 }; proj(k * 6.4, 0, 1.07, top); R(a.x - Math.max(1, a.s * 0.04), top.y, Math.max(1, a.s * 0.08), a.y - top.y, "#2a2e36"); } }
    for (let z = 0.06; z < 0.9; z += 0.12) { const l = { x: 0, y: 0, z: 0, s: 0 }, r = { x: 0, y: 0, z: 0, s: 0 }; proj(-6.4, 0, z, l); proj(6.4, 0, z, r); if (l.s && r.s) { g.fillStyle = "#1b1f26"; g.fillRect(Math.round(Math.min(l.x, r.x)), Math.round(l.y), Math.round(Math.abs(r.x - l.x)), 1); } }
    quad(-6.4, 0, 1.0, 6.4, 0, 0.86, 6.4, 0, 0.92, -6.4, 0, 1.07, "#f4f6f8");
  }

  /* ---------- the corridor (venue's own tunnel) ---------- */
  const TUN = { hw: 1.35, h: 2.7, len: 26 };          // corridor half-width, height, length to the door (GAME-DESIGN; the clips give no metres)
  function drawTunnel(v, t) {
    const tn = v.tunnel, f = F(), hw = TUN.hw, H = TUN.h;
    const walked = TUN.len - 8.2 + Math.min(1, t / DOOR_T) * 7.0;   // 7 m in 5 s, a walking pace (GAME-DESIGN)
    cam.x = 0; cam.y = walked; cam.yaw = 0;
    const doorY = TUN.len;
    g.fillStyle = tn.ceil; g.fillRect(0, 0, AW, AH);
    // floor, walls, ceiling as four quads from you to the door
    quad(-hw, cam.y - 1, 0, hw, cam.y - 1, 0, hw, doorY, 0, -hw, doorY, 0, tn.floor);
    quad(-hw, cam.y - 1, 0, -hw, doorY, 0, -hw, doorY, H, -hw, cam.y - 1, H, tn.wall);
    quad(hw, cam.y - 1, 0, hw, doorY, 0, hw, doorY, H, hw, cam.y - 1, H, tn.wallDark);
    quad(-hw, cam.y - 1, H, hw, cam.y - 1, H, hw, doorY, H, -hw, doorY, H, tn.ceil);
    // skirting lines where the walls meet the floor
    const lc = sh(tn.floor, -0.3);
    for (const s of [-1, 1]) { const a = { x: 0, y: 0, z: 0, s: 0 }, b = { x: 0, y: 0, z: 0, s: 0 }; proj(s * hw, cam.y + 0.3, 0, a); proj(s * hw, doorY, 0, b); if (a.s && b.s) line2(a.x, a.y, b.x, b.y, lc); }
    // wall decoration every 2.4 m, both sides
    for (let k = Math.floor(cam.y / 2.4); k < doorY / 2.4 - 0.5; k++) {
      const y = k * 2.4 + 1.2; if (y < cam.y + 0.4) continue;
      for (const s of [-1, 1]) deco(tn, s, y, k);
    }
    // ceiling lights coming toward you
    for (let k = Math.floor(cam.y / 3); k < doorY / 3; k++) { const y = k * 3 + 1.5; if (y < cam.y + 0.6) continue; quad(-0.35, y - 0.25, H - 0.01, 0.35, y - 0.25, H - 0.01, 0.35, y + 0.25, H - 0.01, -0.35, y + 0.25, H - 0.01, tn.light); }
    door(tn, doorY, t);
    // escort walking ahead of you (Wimbledon security, AO camera crew walking backwards), guards at the door
    const e = v.escort;
    if (e.who === "security" && t < 4.4) figure(0.25, cam.y + 2.6, { h: 1.85, skin: "#e6bf98", hair: ["#3a2a20", "#24180f", "#5a4636"], shirt: e.col, trousers: e.col, shoes: "#111", lapel: "#e8e8e8", walk: true, t });
    if (e.who === "camera" && t < 4.4) figure(-0.2, cam.y + 2.2, { h: 1.8, skin: "#d9ac85", hair: ["#2a1c14", "#120b07", "#4d3626"], shirt: e.col, trousers: "#22232a", shoes: "#111", pose: "camera", walk: true, t });
    for (let i = 0; i < tn.guards; i++) {
      const gx = tn.guards === 1 ? -hw * 0.65 : (i ? hw : -hw) * 0.65, col = tn.guardCol[i % tn.guardCol.length];
      figure(gx, doorY - 0.6, { h: 1.82, skin: "#e2b892", hair: ["#2a2a2a", "#111", "#444"], shirt: col, trousers: col, shoes: "#0d0d0d", cap: col, L: tn.door === "green-doors" ? { cap: "front" } : {}, t });
    }
  }
  function line2(x0, y0, x1, y1, col) {
    let X0 = Math.round(x0), Y0 = Math.round(y0); const X1 = Math.round(x1), Y1 = Math.round(y1);
    const dx = Math.abs(X1 - X0), dy = -Math.abs(Y1 - Y0), sx = X0 < X1 ? 1 : -1, sy = Y0 < Y1 ? 1 : -1; let err = dx + dy, guard = 4000;
    g.fillStyle = col;
    while (guard--) { if (X0 >= 0 && X0 < AW && Y0 >= 0 && Y0 < AH) g.fillRect(X0, Y0, 1, 1); if (X0 === X1 && Y0 === Y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; X0 += sx; } if (e2 <= dx) { err += dx; Y0 += sy; } }
  }
  function deco(tn, s, y, k) {
    const x = s * (TUN.hw - 0.01), hw = 0.55;
    if (tn.deco === "frames") {                         // framed photos on cream walls (Wimbledon, s4 00:03)
      quad(x, y - hw, 1.0, x, y + hw, 1.0, x, y + hw, 1.9, x, y - hw, 1.9, tn.decoA);
      quad(x, y - hw + 0.08, 1.08, x, y + hw - 0.08, 1.08, x, y + hw - 0.08, 1.82, x, y - hw + 0.08, 1.82, k % 2 ? tn.decoB : sh(tn.decoB, 0.3));
    } else if (tn.deco === "photos") {                  // big black-and-white champion photos (US Open, s3 00:00)
      quad(x, y - 1.0, 0.5, x, y + 1.0, 0.5, x, y + 1.0, 2.4, x, y - 1.0, 2.4, k % 2 ? tn.decoA : sh(tn.decoA, -0.25));
      quad(x, y - 0.3, 0.5, x, y + 0.35, 0.5, x, y + 0.25, 1.9, x, y - 0.2, 1.9, tn.decoB);
      quad(x, y - 0.12, 1.9, x, y + 0.14, 1.9, x, y + 0.14, 2.2, x, y - 0.12, 2.2, tn.decoB);
    } else if (tn.deco === "led") {                     // floor-to-ceiling LED screens, blue and white light, names as bars (AO, s18)
      quad(x, y - 1.05, 0.0, x, y + 1.05, 0.0, x, y + 1.05, TUN.h, x, y - 1.05, TUN.h, k % 2 ? tn.wall : sh(tn.wall, -0.2));
      quad(x, y - 1.05, 0.0, x, y - 0.95, 0.0, x, y - 0.95, TUN.h, x, y - 1.05, TUN.h, tn.decoA);
      for (let j = 0; j < 5; j++) { const z = 0.5 + j * 0.34; quad(x, y + 0.55, z, x, y + 0.85, z, x, y + 0.85, z + 0.22, x, y + 0.55, z + 0.22, tn.decoB); }
    } else if (tn.deco === "streaks") {                 // light streaks across the walls (Roland-Garros, s6 00:05, s7 00:17)
      for (let j = 0; j < 3; j++) { const z = 0.5 + ((k * 7 + j * 5) % 9) * 0.22, d = 0.5 + j * 0.25; quad(x, y - d, z, x, y + d, z + 0.35, x, y + d, z + 0.39, x, y - d, z + 0.04, j % 2 ? tn.decoA : tn.decoB); }
    } else throw new Error(`WalkOn: unknown corridor decoration "${tn.deco}"`);
  }
  function door(tn, y, t) {
    const hw = TUN.hw, H = TUN.h, open = Math.max(0, Math.min(1, (t - 3.2) / 1.0)), glow = sh(cfg.v.bowl.lights ? "#c8d6ff" : "#fff4dc", 0.2);
    quad(-hw, y, 0, hw, y, 0, hw, y, H, -hw, y, H, tn.doorCol);
    const ow = tn.door === "ring" ? 0.95 : 0.8, oh = tn.door === "ring" ? 2.3 : 2.25;
    quad(-ow, y + 0.01, 0, ow, y + 0.01, 0, ow, y + 0.01, oh, -ow, y + 0.01, oh, glow);   // the light of the bowl through the opening
    if (tn.door === "green-doors") {                    // dark green double doors swing open (s4 01:15-01:33, s16)
      const leaf = 0.8 * (1 - open);
      quad(-ow, y, 0, -ow + leaf, y, 0, -ow + leaf, y, oh, -ow, y, oh, tn.doorCol);
      quad(ow - leaf, y, 0, ow, y, 0, ow, y, oh, ow - leaf, y, oh, sh(tn.doorCol, -0.15));
      quad(-ow - 0.12, y - 0.01, oh, ow + 0.12, y - 0.01, oh, ow + 0.12, y - 0.01, oh + 0.14, -ow - 0.12, y - 0.01, oh + 0.14, tn.frame);
      quad(-0.9, y - 0.02, oh + 0.22, 0.9, y - 0.02, oh + 0.22, 0.9, y - 0.02, oh + 0.3, -0.9, y - 0.02, oh + 0.3, "#d8d2b8");   // the line over the door (s15), drawn as a plain band, no words
    } else if (tn.door === "ring") {                    // the round lit ring at the mouth (s10 01:33)
      const c = { x: 0, y: 0, z: 0, s: 0 }; proj(0, y - 0.02, 1.25, c);
      if (c.s) { const r0 = 1.25 * c.s, r1 = 1.05 * c.s; for (let yy = -r0 | 0; yy <= r0; yy++) { const a = Math.sqrt(Math.max(0, r0 * r0 - yy * yy)), b = Math.sqrt(Math.max(0, r1 * r1 - yy * yy)); R(c.x - a, c.y + yy, a - b, 1, tn.doorCol); R(c.x + b, c.y + yy, a - b, 1, tn.doorCol); } }
    } else if (tn.door === "blue-mouth") {              // blue wall at the mouth with an LED board beside it (s3 00:13): lights, no letters
      quad(ow + 0.15, y - 0.01, 1.1, hw, y - 0.01, 1.1, hw, y - 0.01, 2.2, ow + 0.15, y - 0.01, 2.2, "#0b0f1e");
      for (let j = 0; j < 4; j++) quad(ow + 0.25, y - 0.02, 1.3 + j * 0.22, hw - 0.1, y - 0.02, 1.3 + j * 0.22, hw - 0.1, y - 0.02, 1.38 + j * 0.22, ow + 0.25, y - 0.02, 1.38 + j * 0.22, j % 2 ? "#ffffff" : "#5fd0ff");
    } else if (tn.door === "orange-mouth") {            // orange wall round the opening (s7 00:35)
      quad(-hw, y - 0.01, oh, hw, y - 0.01, oh, hw, y - 0.01, H, -hw, y - 0.01, H, tn.frame);
    } else throw new Error(`WalkOn: unknown door "${tn.door}"`);
  }

  /* ---------- first person: your own arms, bag strap, racket, from your kit and racket colours ---------- */
  function you(t, beat) {
    const Y = cfg.you, P = Y.P, sk = Y.lk.skin, shirt = P.shirt, sleeve = P.sleeveless ? sk : shirt, rk = Y.lk.racket;
    const S = Math.min(AW, AH) / 180, bob = cam.moving && !cfg.still ? Math.round(Math.sin(t * 11) * S) : 0;
    const bagSide = Y.carry.bag === "right" ? 1 : -1, waveSide = Y.carry.wave === "right" ? 1 : -1, playSide = Y.lefty ? -1 : 1;
    const cx = AW / 2;
    if (beat === "tunnel" || beat === "emerge") {
      const down = Math.max(0, cam.look);              // looking down: your chest and the strap fill the bottom
      const top = AH - (14 + 52 * down) * S + bob;
      R(cx - 46 * S, top, 92 * S, AH - top, shirt);
      R(cx - 46 * S, top, 92 * S, S, sh(shirt, 0.18));
      if (down > 0.2) R(cx - 30 * S, top + 40 * S, 60 * S, AH, P.shorts);
      for (let k = 0; k < 12; k++) R(cx + bagSide * (40 - k * 7) * S - 4 * S, top + k * 5 * S - 6 * S, 8 * S, 6 * S, "#141418");   // the strap across your chest
      R(cx + bagSide * 50 * S - 9 * S, top - 26 * S, 7 * S, 30 * S, rk.frame); R(cx + bagSide * 50 * S - 1 * S, top - 20 * S, 5 * S, 24 * S, rk.accent);   // handles over the bag shoulder
      R(cx + bagSide * 34 * S - 7 * S, top + 4 * S, 14 * S, 12 * S, sk);                                                                               // the bag hand on the strap
      const sw = cfg.still ? 0 : Math.round(Math.sin(t * 5.5) * 6 * S);
      R(cx - bagSide * 58 * S - 7 * S + sw, AH - 24 * S + bob, 14 * S, 24 * S, sk);                                                                // the free hand swinging
    } else if (beat === "wave") {
      const u = Math.min(1, (t - beatStart("wave")) / 0.5, (beatStart("bench") - t) / 0.4);
      const wv = cfg.still ? 0 : Math.round(Math.sin(t * 9) * 7 * S), hx = cx + waveSide * 54 * S + wv, hy = AH - u * 96 * S + bob;
      R(hx - 9 * S, hy + 34 * S, 18 * S, AH, sleeve); R(hx - 7 * S, hy + 18 * S, 14 * S, 18 * S, sk);                                             // arm
      R(hx - 10 * S, hy, 20 * S, 20 * S, sk); for (let f = 0; f < 4; f++) R(hx - 10 * S + f * 5 * S, hy - 10 * S, 4 * S, 11 * S, sk);              // open palm, fingers
      R(hx + waveSide * -12 * S - (waveSide < 0 ? 0 : 4 * S), hy + 6 * S, 4 * S, 9 * S, sk);                                                         // thumb
      R(hx - 10 * S, hy + 19 * S, 20 * S, S, sh(sk, -0.25));
      for (let k = 0; k < 6; k++) R(cx + bagSide * (40 - k * 7) * S - 4 * S, AH - 16 * S + k * 3 * S + bob, 8 * S, 5 * S, "#141418");                // strap still on
    } else if (beat === "bench") {
      const u = ease((t - 10.8) / 1.6);              // bag down on the chair, unzip, a racket comes out
      if (cam.look > 0.25) {
        const by = AH - 70 * S, bagW = 120 * S;
        R(cx - bagW / 2, by, bagW, 46 * S, "#1c1d22"); R(cx - bagW / 2, by, bagW, 4 * S, rk.accent); R(cx - bagW / 2 + 6 * S, by + 18 * S, bagW - 12 * S, 2 * S, "#3a3b44");
        const ry = by - u * 40 * S;
        R(cx + playSide * 20 * S - 5 * S, ry - 30 * S, 10 * S, 56 * S, rk.frame); R(cx + playSide * 20 * S - 3 * S, ry - 28 * S, 6 * S, 14 * S, rk.accent);
        R(cx + playSide * 20 * S - 9 * S, ry + 2 * S, 18 * S, 14 * S, sk);                                                                           // your hand on the grip
        R(cx - playSide * 40 * S - 8 * S, by + 10 * S, 16 * S, 14 * S, sk);                                                                          // the other hand holds the bag
      }
    } else if (beat === "first_ball") {
      // your racket held out on your playing side (lefties on the left), face up for the ball (s13: one bounce to the hip)
      const lift = ease((t - 18.4) / 0.8), hx = cx + playSide * 44 * S, hy = AH - (34 + 26 * lift) * S;
      const rx = 30 * S, ry = 20 * S;
      for (let yy = -ry | 0; yy <= ry; yy++) {
        const a = rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry))), b = Math.max(0, a - 3 * S);
        R(hx - a, hy + yy, a - b, 1, rk.frame); R(hx + b, hy + yy, a - b, 1, rk.frame);
        if (b > 0 && Math.round(yy / S) % 4 === 0) R(hx - b, hy + yy, 2 * b, 1, "#d9dde4");
      }
      for (let xx = -24; xx <= 24; xx += 6) R(hx + xx * S, hy - ry + 3 * S, 1, 2 * ry - 6 * S, "#d9dde4");
      R(hx - rx, hy - S, 2 * rx, 2 * S, rk.accent);
      R(hx - 4 * S, hy + ry, 8 * S, 30 * S, rk.frame); R(hx - 5 * S, hy + ry + 26 * S, 10 * S, AH, "#f2f2ef");                                        // throat, grip
      R(hx - 9 * S, hy + ry + 30 * S, 18 * S, 16 * S, sk);
      const bt = t - FEED.catch;
      if (bt >= 0) ball(hx + 6 * S, hy - 4 * S - Math.max(0, Math.sin(Math.min(1, bt / 0.35) * Math.PI)) * 6 * S, 3.2 * S);   // the ball settles on your strings
    }
  }

  /* ---------- the whole frame ---------- */
  const DRAW = [];                                    // billboards sorted far to near (re-used array, no per-frame allocation of the list)
  function render(ctx, backW, backH, t, c) {
    ensure(backW, backH); cfg = c;
    cfgKey = c.venue + c.session; buildCrowd(c.v, c.session);
    const v = c.v, beat = beatAt(t), yH = c.you.heightM;
    eyeZ = yH * EYE; VX = AW / 2;
    if (t < DOOR_T) {
      const lookDown = t < 1.8 ? 0.55 : Math.max(0, 0.55 - (t - 1.8) * 0.6);   // eyes down in the corridor, then up at the door (s7 00:25)
      cam.look = lookDown; cam.moving = true;
      HY = Math.round(AH * (0.46 - 0.34 * lookDown)) + (cfg.still ? 0 : Math.round(Math.sin(t * 11) * Math.min(AW, AH) / 180));
      drawTunnel(v, t);
      you(t, "tunnel");
      if (t > FLASH_IN) fade("white", (t - FLASH_IN) / (DOOR_T - FLASH_IN));
    } else {
      pathAt(t, cam); oppAt(t, opp);
      HY = Math.round(AH * (0.46 - 0.34 * cam.look)) + (cam.moving && !cfg.still ? Math.round(Math.sin(t * 11) * Math.min(AW, AH) / 180) : 0);
      drawBowl(v, t);
      drawNet();
      people(v, t, c);
      you(t, beat);
      if (t < DOOR_T + 0.9) fade("white", 1 - (t - DOOR_T) / 0.9);   // the bright bowl after the dark corridor
    }
    if (t < 0.6) fade("black", 1 - t / 0.6);
    if (t > T_END - 0.5) fade("black", (t - (T_END - 0.5)) / 0.5);
    skipMark();
    // copy to the screen at a whole-number scale, smoothing off
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(art, 0, 0, AW, AH, Math.floor((backW - AW * K) / 2), Math.floor((backH - AH * K) / 2), AW * K, AH * K);
  }
  function skipMark() {                               // two small pixel arrows, bottom right: tap or press a key to skip (no words)
    const s = Math.max(1, Math.round(Math.min(AW, AH) / 180)), x = AW - 16 * s, y = AH - 12 * s;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { R(x + k * 5 * s + i * s, y + i * s, s, (8 - 2 * i) * s, "#c9d2e2"); }
  }
  function kitOf(P) { return { shirt: P.shirt, shorts: P.shorts, shoes: P.shoes || "#f4f4f0", sleeveless: !!P.sleeveless, cap: P.cap }; }
  function people(v, t, c) {
    let n = 0;
    const add = (x, y, spec) => { DRAW[n] = DRAW[n] || { x: 0, y: 0, d: 0, spec: null }; const e = DRAW[n++]; e.x = x; e.y = y; e.spec = spec; e.d = (x - cam.x) * Math.sin(cam.yaw) + (y - cam.y) * Math.cos(cam.yaw); };
    const bk = v.ballKids.kit, kid = { h: 1.45, skin: "#d9ac85", hair: ["#2a1c14", "#120b07", "#4d3626"], shirt: bk.shirt, stripe: bk.stripe, shorts: bk.shorts, shoes: "#f4f4f0", t };
    const um = v.umpire, ump = { h: 1.78, skin: "#e8c09a", hair: ["#3a2a20", "#24180f", "#5a4636"], shirt: um.shirt, trousers: um.trousers, shoes: "#1a1a1a", t };
    // the umpire: in the chair until the toss, then at the net (s12: on court before the players; the toss at the net)
    const tossT = beatStart("coin_toss");
    if (t < tossT) add(PLACES.umpChair[0], PLACES.umpChair[1], { ...ump, pose: "seated", lift: 1.9 });
    else add(PLACES.umpNet[0], PLACES.umpNet[1], { ...ump, coin: t > COIN.up - 0.4 && t < COIN.up });
    // your chair and his chair, the umpire's chair (boxes)
    // ball kids: walking with you (RG: ahead, s7/s8), lining the wall (US Open s1 02:20, AO), behind you at Wimbledon (s4: not in your view)
    if (v.ballKids.walkOn === "ahead" && t < beatStart("bench") + 1.2) { const k = { x: 0, y: 0, yaw: 0, look: 0, moving: false }; pathAt(Math.min(t + 0.9, beatStart("bench") + 1.0), k); add(k.x - 0.3, k.y + 0.4, { ...kid, walk: true }); }
    if (v.ballKids.walkOn === "wall" || v.ballKids.walkOn === "behind") for (const [x, y] of PLACES.wallKids) add(x, y, kid);
    // the opponent in his kit, look and racket bag (until he leaves it at his chair)
    const O = c.opp, ok = kitOf(O.P);
    add(opp.x, opp.y, { h: O.heightM, lv: O.lv, skin: O.lk.skin, hair: O.lk.hair, L: O.lk.L, cap: ok.cap, shirt: ok.shirt, shorts: ok.shorts, shoes: ok.shoes, sleeveless: ok.sleeveless,
                        walk: opp.moving, t, bag: t < 10.2 ? O.carry.bag : null, bagCol: "#1c1d22", racket: O.lk.racket });
    // AO: the trophy on its plinth and flags by the mouth (s9 01:09-01:13), then at the net for the photo (s9 03:36)
    if (v.bowl.trophy) {
      const tp = t < beatStart("bench") ? [2.2, -16.6] : [-2.4, -1.2];   // on court it stands between the group and the photographers
      add(tp[0], tp[1], { kind: "trophy", t });
      if (t < beatStart("bench")) { add(5.2, -16.8, { kind: "flag", col: "#c8102e", t }); add(1.8, -17.2, { kind: "flag", col: "#00843d", t }); }
    }
    // coin toss guests (US Open, AO), then the photographers for the photo
    const gs = v.guests;
    if (t > tossT - 0.6 && t < beatStart("first_ball") + 0.4) {
      if (gs.adult) add(PLACES.guest[0], PLACES.guest[1], { h: 1.86, skin: "#efc6a0", hair: ["#7a6a5a", "#4a3a2a", "#a89a88"], shirt: gs.adultCol, trousers: gs.adultCol, shoes: "#111", lapel: "#e8e0e0", t });
      if (gs.child) add(PLACES.child[0], PLACES.child[1], { h: 1.32, skin: "#f0c9a2", hair: ["#c8a060", "#9a7840", "#e8c890"], shirt: gs.childCol, shorts: "#1b1b22", shoes: "#f4f4f0", t });
    }
    for (let i = 0; i < 4; i++) add(PLACES.photog[0] - (i % 2) * 0.5, PLACES.photog[1] + i * 0.6 - 0.9, { h: 1.75, skin: ["#e1b48b", "#c99a72", "#f0c9a2", "#8a5a3c"][i], hair: ["#2a2a2a", "#111", "#444"], shirt: "#22262e", trousers: "#2a2e36", shoes: "#111", pose: i % 2 ? "camera" : "crouch", t });
    // the base ball kid who gives you the first ball: hands behind the back, then the arm straight up with one ball in the
    // open palm (s13, s14), then the one-bounce feed to your hip (s13)
    const fk = PLACES.feedKid, armUp = t > FEED.up && t < FEED.go ? "right" : null;
    add(fk[0], fk[1], { ...kid, armUp, other: v.feed.other });
    // sort far to near and draw (insertion sort on the re-used list)
    for (let i = 1; i < n; i++) { const e = DRAW[i]; let j = i - 1; while (j >= 0 && DRAW[j].d < e.d) { DRAW[j + 1] = DRAW[j]; j--; } DRAW[j + 1] = e; }
    chairs();
    for (let i = 0; i < n; i++) { const e = DRAW[i]; if (e.spec.kind) prop(e.x, e.y, e.spec); else if (e.spec.lift) liftFigure(e.x, e.y, e.spec); else figure(e.x, e.y, e.spec); }
    // the fed ball: from the kid's raised hand, one bounce two thirds of the way, up to your racket (GAME-DESIGN path, s13 rule)
    if (t >= FEED.go && t < FEED.catch) {
      const hx = fk[0] + 0.25, hy = fk[1], tx = cam.x + (c.you.lefty ? 0.45 : -0.45), ty = cam.y - 0.7;   // facing the back wall your right is -x
      const bxp = lerp(hx, tx, 0.66), byp = lerp(hy, ty, 0.66);
      let x, y, z;
      if (t < FEED.bounce) { const u = (t - FEED.go) / (FEED.bounce - FEED.go); x = lerp(hx, bxp, u); y = lerp(hy, byp, u); z = lerp(1.95, 0, u) + Math.sin(u * Math.PI) * 0.3; }
      else { const u = (t - FEED.bounce) / (FEED.catch - FEED.bounce); x = lerp(bxp, tx, u); y = lerp(byp, ty, u); z = Math.sin(u * Math.PI * 0.62) * 1.0; }
      const p = { x: 0, y: 0, z: 0, s: 0 }; proj(x, y, z, p);
      if (p.s) { const sh0 = { x: 0, y: 0, z: 0, s: 0 }; proj(x, y, 0, sh0); R(sh0.x - p.s * 0.04, sh0.y, Math.max(1, p.s * 0.08), 1, sh(cfg.v.bowl.court, -0.35)); ball(p.x, p.y, p.s * 0.045); }
    }
    if (t > COIN.up && t < COIN.down) {               // the coin goes up and comes down (s12: the umpire tosses a coin)
      const u = (t - COIN.up) / (COIN.down - COIN.up), z = 1.5 + Math.sin(u * Math.PI) * 1.1, p = { x: 0, y: 0, z: 0, s: 0 };
      proj(PLACES.umpNet[0] + 0.25, PLACES.umpNet[1], z, p); if (p.s) R(p.x, p.y, Math.max(1, p.s * 0.03), Math.max(1, p.s * (0.01 + 0.02 * Math.abs(Math.sin(t * 30)))), "#e8d27a");
    }
  }
  function prop(x, y, sp) {                           // the AO trophy on a plinth, a flag on a pole (GAME-DESIGN shapes)
    const p = { x: 0, y: 0, z: 0, s: 0 }; proj(x, y, 0, p); if (!p.s) return; const u = p.s;
    if (sp.kind === "trophy") {
      R(p.x - 0.22 * u, p.y - 0.85 * u, 0.44 * u, 0.85 * u, "#1b2a5a"); R(p.x - 0.22 * u, p.y - 0.85 * u, 0.44 * u, Math.max(1, 0.04 * u), "#5fd0ff");
      R(p.x - 0.06 * u, p.y - 1.0 * u, 0.12 * u, 0.15 * u, "#c9a64a"); R(p.x - 0.14 * u, p.y - 1.3 * u, 0.28 * u, 0.3 * u, "#e8c860");
      R(p.x - 0.2 * u, p.y - 1.26 * u, 0.06 * u, 0.17 * u, "#e8c860"); R(p.x + 0.14 * u, p.y - 1.26 * u, 0.06 * u, 0.17 * u, "#e8c860");
    } else if (sp.kind === "flag") {
      R(p.x, p.y - 2.6 * u, Math.max(1, 0.04 * u), 2.6 * u, "#c9ced8");
      const wv = cfg.still ? 0 : Math.round(Math.sin(sp.t * 4 + x) * 0.05 * u);
      R(p.x + Math.max(1, 0.04 * u), p.y - 2.6 * u + wv, 0.8 * u, 0.5 * u, sp.col);
    } else throw new Error(`WalkOn: unknown prop "${sp.kind}"`);
  }
  function liftFigure(x, y, spec) {                   // the umpire up on his chair: draw him 1.9 m higher by shifting his feet up the screen
    const save = eyeZ; eyeZ = save - spec.lift; figure(x, y, spec); eyeZ = save;
  }
  function chairs() {                                 // the umpire's chair and both players' chairs (GAME-DESIGN boxes in the venue's colours)
    const wall = cfg.v.bowl.wall, [ux, uy] = PLACES.umpChair, leg = sh(wall, -0.35);
    for (const dx of [-0.42, 0.36]) quad(ux + dx, uy, 0, ux + dx + 0.06, uy, 0, ux + dx + 0.06, uy, 1.85, ux + dx, uy, 1.85, leg);   // two legs
    for (let k = 1; k < 5; k++) quad(ux - 0.42, uy - 0.01, k * 0.38, ux + 0.42, uy - 0.01, k * 0.38, ux + 0.42, uy - 0.01, k * 0.38 + 0.05, ux - 0.42, uy - 0.01, k * 0.38 + 0.05, leg);   // ladder rungs
    quad(ux - 0.5, uy - 0.02, 1.85, ux + 0.5, uy - 0.02, 1.85, ux + 0.5, uy - 0.02, 1.95, ux - 0.5, uy - 0.02, 1.95, "#c9ced8");   // platform
    quad(ux - 0.4, uy + 0.2, 1.95, ux + 0.4, uy + 0.2, 1.95, ux + 0.4, uy + 0.2, 2.75, ux - 0.4, uy + 0.2, 2.75, sh(wall, -0.15));   // seat back
    for (const [cx, cy] of [PLACES.myChair, PLACES.oppChair]) {
      quad(cx - 0.8, cy, 0, cx + 0.8, cy, 0, cx + 0.8, cy, 0.48, cx - 0.8, cy, 0.48, sh(wall, -0.1));
      quad(cx - 0.8, cy + 0.25 * Math.sign(cx), 0.48, cx + 0.8, cy + 0.25 * Math.sign(cx), 0.48, cx + 0.8, cy + 0.25 * Math.sign(cx), 1.0, cx - 0.8, cy + 0.25 * Math.sign(cx), 1.0, sh(wall, 0.12));
    }
  }

  const api = { create, BEATS, T_END, PATH, PLACES, FEED, COIN, beatAt, pathAt, prepare, ART };
  root.WalkOn = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
