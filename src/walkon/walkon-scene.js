/* WALK-ON SCENE (Claude, Dec 9; Ryan: Grokbot's demo is "way too inaccurate"; plan docs/plans/LOCKER-WALKON-PLAN.md).
   The walk-on as TV shows it, drawn with the MATCH'S OWN renderer: proj() and its camera globals, drawCourt (the stadium bowl,
   the court, the sky of the venue's session), drawCourtLines, drawNet and drawPlayer (the same faces, kits, heights and gait
   the match uses, so the hand-off to the first point changes nothing on screen). Grokbot's facts stay in charge: the beat
   order and every venue value come from src/walkon/walkon-data.js (WalkOnData; each value names its clip and time).
   Shots (each unaligned cut dips through black for 3 frames at 60 fps, so two framings never
   share the screen. Times in seconds, beats from WalkOnData.BEATS):
     A 0.0-2.5   tunnel      a camera walks backwards in front of you down the corridor (s18), venue walls and deco, escort
     P 2.5-4.6   portrait    the pro's photo fills the frame (its own dark field, not cut out) and his name
     B 4.6-6.3   emerge      you come out of the mouth into the bowl, close enough to read the build
     W 6.3-6.75  wave        the free hand (CARRY.wave; Nadal's right hand is sourced) comes up
     M 6.75-7.75 mid         waist-up: the open palm waves at the crowd (Ryan, Dec 27: "emphasize their hands")
     V 7.75-8.4  wide        the bowl, then the chair
     H 10.15-11.6 hands      close on his hands at the bench: he straightens the strings (GAME-DESIGN)
     C 8.4-10.15 bench       to your chair beside the umpire's chair (s1 02:31, s4 03:50); the bag comes off the shoulder
     D 11.6-14.6 coin toss   both players and the umpire at the net (guest and coin-toss child where the film has them)
     E 14.6-16.4 photo       the line-up at the net, seen from the photographer
     F 16.4-21.0 first ball  you walk to your baseline with the racket, the ball kid raises one ball in an open palm (s14)
                             and feeds it with one bounce (s13); the camera cranes up into the broadcast camera, exactly.
   MIRRORED SHOTS (B-E): proj() always looks along +y, so to see your face the world is turned round (x, y -> -x, -y), the
   way the online view turns the other device's world. In B-E your real end is the far end: your door and chair are at -x, +y.
   F is the real world again and ends on the match's own start (pos[], the ball beside the server, CAMS.broadcast).
   F draws the match's own umpire, judges, benches and ball kids (officialsItems), so nothing pops at the hand-off.
   Places, walking speeds, the chair and camera positions are GAME-DESIGN; the film gives the order, the kits, the bag and
   wave hands, the escort, the ball kids' hands, the guests. Extras (umpire, ball kids, guests, guards, security) are drawn by
   drawPlayer too, at their own height (GAME-DESIGN: ball kid 1.45 m, child 1.25 m, adults 1.78-1.85 m).
   Uses index.html's globals at call time only; it has no state of its own between walk-ons. */
(function (root) {
  const D = root.WalkOnData;
  if (!D) throw new Error("WalkOnScene: src/walkon/walkon-data.js must load first");
  const WalkGait = root.WalkGait;
  if (!WalkGait) throw new Error("WalkOnScene: src/animation/walk-gait.js must load first");
  const SHOTS = [
    { id: "A", t0: 0.0 },   // tunnel tracking
    { id: "P", t0: 2.5 },   // head-and-shoulders close-up, name caption (still inside the tunnel beat)
    { id: "B", t0: 4.6 },   // emerge onto the court
    { id: "W", t0: 6.3 },   // wave, full body
    { id: "M", t0: 6.75 },  // waist-up: the open hand waving
    { id: "V", t0: 7.75 },  // wide
    { id: "C", t0: 8.4 }, { id: "H", t0: 10.15 },   // H: close on his hands at the bench, straightening the strings
    { id: "D", t0: 11.6 }, { id: "E", t0: 14.6 }, { id: "F", t0: 16.4 },
  ];
  const T_END = D.T_END;
  const shotAt = t => { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.t0) s = x; return s; };
  const clamp01 = u => u < 0 ? 0 : u > 1 ? 1 : u;
  const ease = u => { u = clamp01(u); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  /* A walking path: keys [t, x, y]. Constant speed (the walk is already under way at a cut), then a smooth stop over the last
     quarter of the final segment, with no jump in speed (the gait reads the velocity worked out from this same path, so the
     feet never skate). Stop profile: p(u) = v·u up to u = a, then v·a + v·(u − a) − v·(u − a)² / (2(1 − a)), v = 2 / (1 + a). */
  const STOP_A = 0.75, STOP_V = 2 / (1 + STOP_A);
  const stopP = u => u < STOP_A ? STOP_V * u : STOP_V * STOP_A + STOP_V * (u - STOP_A) - STOP_V * (u - STOP_A) ** 2 / (2 * (1 - STOP_A));
  function walk(keys, t) {
    if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
      const a = keys[i - 1], c = keys[i], u = (t - a[0]) / (c[0] - a[0]), w = i === keys.length - 1 ? stopP(u) : u;
      return { x: lerp(a[1], c[1], w), y: lerp(a[2], c[2], w) };
    }
    const z = keys[keys.length - 1]; return { x: z[1], y: z[2] };
  }

  /* ---------- the people ---------- */
  let C = null;                                   // this walk-on: config, dressed copies, bodies
  /* 3-frame dip through black, centered on the cut (one dark frame, one half-dark each side).
     Close-up, the wave picture, the mid push, the wide, and the return from the wave. */
  const bars = Object.create(null);
  function lowerThird(P) {
    const id = (P && P.id) || "x";
    const name = ((P && P.first) ? P.first + " " : "") + ((P && P.last) || "PLAYER");
    const code = P && typeof P.code === "string" ? P.code : "";
    const prof = root.PlayerProfiles && P && root.PlayerProfiles[id];
    const rank = prof && typeof prof.rank === "number" ? prof.rank : (P && typeof P.rank === "number" ? P.rank : null);
    const sub = [code, rank == null ? "" : String(rank)].filter(Boolean).join("   ·   ");
    const key = id + "|" + name + "|" + sub;
    if (bars[key]) return bars[key];
    if (!root.document) return null;
    const c = root.document.createElement("canvas");
    c.width = 760; c.height = sub ? 118 : 78;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(8, 12, 20, 0.82)"; g.fillRect(14, 0, c.width - 14, c.height);
    g.fillStyle = "#d8ee4c"; g.fillRect(0, 0, 10, c.height);
    g.fillStyle = "#f4f6f2"; g.font = "700 46px sans-serif"; g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText(name, 32, sub ? 42 : c.height / 2);
    if (sub) { g.fillStyle = "#d8ee4c"; g.font = "600 26px sans-serif"; g.fillText(sub, 32, 88); }
    bars[key] = c;
    return c;
  }
  const DIPS = [2.5, 6.75, 7.75, 8.4, 10.15, 11.6];
  function cutDip(t) {
    let a = 0;
    for (let i = 0; i < DIPS.length; i++) {
      const n = Math.round((t - DIPS[i]) * 60);
      const k = n === 0 ? 1 : (n === 1 || n === -1) ? 0.5 : 0;
      if (k > a) a = k;
    }
    return a;
  }
  const FP = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
  function fp(i, x, y) {
    const d = Math.max(0.4, y + CAM_BACK), p = FP[i];
    p.x = BW / 2 + (x - CAM_X) * F / d;
    p.y = HZ + CAM_H * F / d;
    return p;
  }
  function fquad(col) {
    b.fillStyle = col; b.beginPath();
    b.moveTo(FP[0].x, FP[0].y); b.lineTo(FP[1].x, FP[1].y); b.lineTo(FP[2].x, FP[2].y); b.lineTo(FP[3].x, FP[3].y);
    b.closePath(); b.fill();
  }
  function ground(x0, y0, x1, y1, col) {
    if (y1 + CAM_BACK < 0.45) return;
    const a = y0 + CAM_BACK < 0.45 ? -CAM_BACK + 0.45 : y0;
    fp(0, x0, a); fp(1, x1, a); fp(2, x1, y1); fp(3, x0, y1); fquad(col);
  }
  const HEIGHT_FIX = h => 1.88 + (h - 1.88) / HEIGHT_CONTRAST;   // an extra's heightM so visHeight() draws him at his true height h
  function extra(base, h, kg, shirt, shorts, skinK, hair) {
    const sk = SCENE().skin;
    return { ...base, look: null, outfits: {}, cap: undefined, sleeve: undefined, shirtLow: undefined, socks: undefined, sleeveless: false,
             heightM: HEIGHT_FIX(h), weightKg: kg, shirt, shorts, ui: shirt, shoes: "#f2f2ef", skin: sk[skinK % sk.length], hair: hair || "#2a1c14",
             extra: true, hairTone: [hair || "#2a1c14", shade(hair || "#2a1c14", -0.35), shade(hair || "#2a1c14", 0.25)], hairStyle: { texture: "straight", top: "short" } };
  }
  const photo = () => (root.SpriteWalk && SpriteWalk.portrait && SpriteWalk.portrait(PLAYERS[0].id)) || null;
  function begin(conf) {
    photo();                                                       // asked for now, needed 2.5 s from now
    if (root.SpriteWalk && SpriteWalk.start && !(root.Body3D && Body3D.on)) { SpriteWalk.start(PLAYERS[0].id); SpriteWalk.start(PLAYERS[1].id); }
    const v = conf.v, you = PLAYERS[0], opp = PLAYERS[1];
    const base = ROSTER.find(p => !HANDEDNESS.lefty(p.id));                        // proportions for the extras: a right-handed pro's segment table
    const side = (P, s) => ({ ...P, side: s });
    C = {
      conf, v, last: -1,
      P0: { x: pos[0].x, y: pos[0].y }, P1: { x: pos[1].x, y: pos[1].y }, server: S.server,
      you: { front: side(you, "far"), back: side(you, "near") }, opp: { front: side(opp, "far"), back: side(opp, "near") },
      bag: D.carry(you.id), bagOpp: D.carry(opp.id),
      ex: {
        umpire: extra(base, 1.80, 80, v.umpire.shirt, v.umpire.trousers, 0, "#3a2a20"),
        kid: extra(base, 1.45, 40, v.ballKids.kit.shirt, v.ballKids.kit.shorts, 2, "#5a4232"),
        kid2: extra(base, 1.45, 40, v.ballKids.kit.shirt, v.ballKids.kit.shorts, 1, "#2a1c14"),
        guest: v.guests.adult ? extra(base, 1.78, 82, v.guests.adultCol, "#1b1b22", 2, "#8a8a8a") : null,
        child: v.guests.child ? extra(base, 1.25, 28, v.guests.childCol, "#1b1b22", 1, "#5a4232") : null,
        security: extra(base, 1.85, 90, v.escort.col, v.escort.col, 3, "#1b1b1f"),
        guard0: extra(base, 1.83, 86, v.tunnel.guardCol[0], v.tunnel.guardCol[1], 0, "#2a1c14"),
        guard1: extra(base, 1.80, 84, v.tunnel.guardCol[0], v.tunnel.guardCol[1], 4, "#1b1b1f"),
      },
      bodies: {}, bodyStats: {},
    };
    for (const k in C.ex) if (C.ex[k]) C.bodyStats[k] = bodyFor(C.ex[k]);
  }
  function body(name) { return C.bodies[name] || (C.bodies[name] = Object.assign(newBody(0), { x: 0, y: 0 })); }
  const HOP_M = 0.045;   // GAME-DESIGN metres: the sourced coin-toss jump has no measured height (WalkOnData entrance, nadal)
  /* Move a body along the path at HIS walking speed (WalkGait: speed = stride × cadence). The path's last point
     is the goal; a shot cut snaps him to that shot's start (TV cuts). The old clock `p.run += dt * (0.4 + sp/3)`
     advanced a run cycle that was not distance/stride, so the stance foot skated. */
  function place(name, path, t, dt, carry, by) {   // by: seconds he has to get there; a slow walker then starts closer, nobody is late
    const p = body(name);
    const who = name === "you" ? PLAYERS[0] : name === "opp" ? PLAYERS[1] : C.ex[name];
    const H = who.heightM, id = who.id;
    const st = p._wg || (p._wg = WalkGait.make()); if (!who.extra && root.WalkStyle) { const w = WalkStyle.of(id); st.sk = w.sk; st.ck = w.ck; }
    const ent = id && D.CARRY[id] ? D.entrance(id) : D.COMMON;
    const mode = ent.paceShot && ent.paceShot.indexOf(C.shot) >= 0 ? "fast" : "normal";
    const hop = ent.hopShot && ent.hopShot.indexOf(C.shot) >= 0 ? HOP_M : 0;
    st.hopAmp = hop;
    if (p._cut !== C.shot) {
      p._cut = C.shot;
      const at = path(t), end = path(1e9);
      let hx = end.x - at.x, hy = end.y - at.y, d = Math.hypot(hx, hy);
      if (d < 1e-4) { hx = 0; hy = 1; d = 1; }
      WalkGait.seed(st, at.x, at.y, hx / d, hy / d, H, mode);
      const can = by ? Math.max(0.5, st.speed * by - 0.45) : d; if (d > can) WalkGait.seed(st, end.x - hx / d * can, end.y - hy / d * can, hx / d, hy / d, H, mode);
    } else {
      const end = path(1e9);
      WalkGait.advance(st, dt, H, end.x, end.y, mode);
    }
    p.x = st.x; p.y = st.y;
    p.vx = st.hx * st.speedUsed; p.vy = st.hy * st.speedUsed;
    p.moving = st.speedUsed > 0.2;
    p._phase = st.frac; p.gait = st;
    p.carry = carry || null; p.walkIn = 1;
    if (p.carry) {
      if (ent.shoesShots && ent.shoesShots.indexOf(C.shot) >= 0) p.carry.shoes = 1;
      if (ent.bags === 2) p.carry.bags = 2;
    }
    return p;
  }
  function stand(name, x, y, dt, carry) { return place(name, () => ({ x, y }), 0, dt, carry); }
  /* Draw through seat k (0 = you, 1 = the other pro or an extra): the same borrow drawServeInset and ProPaint make. */
  function drawIn(k, Pd, Bd, p, lift) {
    const keepP = PLAYERS[k], keepB = BODY[k], keepA = RP_A[k], keepH = CAM_H;
    PLAYERS[k] = Pd; BODY[k] = Bd; if (lift) CAM_H -= lift;        // lifting a figure by L = lowering the camera by L for him
    try { drawPlayer(k, p, 0); } finally { PLAYERS[k] = keepP; BODY[k] = keepB; RP_A[k] = keepA; CAM_H = keepH; }
  }
  const actor = (y, draw) => ({ y, draw });
  function shadowAt(x, y, r) {
    const p = proj(x, y), w = r * p.s, h = w * 0.3; if (p.s > 900 || w < 0.3) return;
    b.fillStyle = "rgba(8,12,24,0.3)"; b.beginPath(); b.ellipse(p.x, p.y, w, h, 0, 0, Math.PI * 2); b.fill();
  }
  const near = p => p.y + CAM_BACK > 0.9;                         // closer than 0.9 m (or behind the camera): not drawn
  function pro(items, who, view, p) {
    if (!near(p)) return;
    const k = who === "you" ? 0 : 1, Pd = C[who][view];
    items.push(actor(p.y, () => {
      let sx = p.x, sy = p.y;
      if (p.gait && !Pd.extra && window.SpriteWalk && SpriteWalk.has(Pd.id)) {
        const f = SpriteWalk.anchor(p.gait); sx = f.x; sy = f.y;
      }
      shadowAt(sx, sy, 0.34); drawIn(k, Pd, BODY[k], p);
    }));
  }
  function ext(items, key, view, p, lift) {
    const Pd0 = C.ex[key]; if (!Pd0 || !near(p)) return;
    if (!p.carry) p.carry = {};                                     // extras never hold a racket
    const Pd = Pd0[view] || (Pd0[view] = { ...Pd0, side: view === "front" ? "far" : "near" });
    items.push(actor(p.y, () => { if (!lift) shadowAt(p.x, p.y, 0.3); drawIn(1, Pd, C.bodyStats[key], p, lift); }));
  }

  /* ---------- camera ---------- */
  const baseF = () => Math.min(BW * 0.63, BH * 0.95);              // resize()'s focal length (the match's)
  function cam(x, y, h, zoom, hz) { CAM_X = x; CAM_BACK = -y; CAM_H = h; F = baseF() * zoom; HZ = hz != null ? hz : BH * 0.45; }
  function broadcast() {                                         // the match's camera; its horizon worked out with the match's own lens
    const t = CAMS.broadcast(), keep = F; F = baseF();
    try { return { x: t.x, y: -t.back, h: t.h, zoom: 1, hz: horizonFor(t) }; } finally { F = keep; }
  }

  /* ---------- props ---------- */
  function box(x0, x1, y, z0, z1, col) { poly([proj(x0, y, z0), proj(x1, y, z0), proj(x1, y, z1), proj(x0, y, z1)], col); }
  function pole(x, y, z0, z1, wM, col) { const a = proj(x, y, z0), c = proj(x, y, z1), w = Math.max(1 / AS, wM * a.s); b.fillStyle = col; b.fillRect(a.x - w / 2, c.y, w, a.y - c.y); }
  /* the umpire's chair: four legs, a ladder, a seat box whose front panel hides his legs (GAME-DESIGN, ~1.45 m seat) */
  function umpChair(items, x, y, t, dt) {
    const col = "#2a3040", panel = C.v.bowl.wall, lift = 1.45;
    items.push(actor(y + 0.35, () => { for (const dx of [-0.38, 0.38]) pole(x + dx, y + 0.35, 0, lift + 0.1, 0.06, col); }));
    ext(items, "umpire", "front", stand("umpire", x, y, dt), lift);
    items.push(actor(y - 0.36, () => {
      for (const dx of [-0.38, 0.38]) pole(x + dx, y - 0.35, 0, lift + 0.1, 0.06, col);
      for (let k = 1; k < 5; k++) box(x - 0.36, x + 0.36, y - 0.36, k * 0.29 - 0.02, k * 0.29 + 0.02, col);   // ladder rungs
      box(x - 0.46, x + 0.46, y - 0.37, lift - 0.02, lift + 0.62, panel); box(x - 0.46, x + 0.46, y - 0.37, lift + 0.56, lift + 0.62, shade(panel, 0.3));
    }));
  }
  function playerChair(items, x, y, bag) {
    const col = C.v.bowl.wall;
    items.push(actor(y + 0.25, () => { box(x - 0.3, x + 0.3, y + 0.25, 0, 0.95, shade(col, -0.25)); }));
    items.push(actor(y - 0.25, () => {
      box(x - 0.3, x + 0.3, y - 0.25, 0.42, 0.5, shade(col, 0.2));
      for (const dx of [-0.27, 0.27]) pole(x + dx, y - 0.25, 0, 0.45, 0.04, "#1b1b1f");
      if (bag) { const lk = RACKET_LOOK[PLAYERS[0].id] || RACKET_LOOK.sinner;                 // the racket bag laid on the chair
        box(x - 0.42, x + 0.42, y - 0.27, 0.5, 0.74, lk.frame || "#1b1b1f"); box(x - 0.42, x + 0.42, y - 0.28, 0.6, 0.63, lk.accent || "#e8e8e6"); }
    }));
  }
  /* the players' mouth in the bowl's back wall (your end, mirrored to +y), framed in the venue's colour (WalkOnData tunnel.door) */
  function mouth(x0, x1) {
    const tn = C.v.tunnel, S0 = STADIUM, yAt = x => S0.b0 * Math.sqrt(Math.max(0, 1 - (x / S0.a0) ** 2)) - 0.05;
    const y0 = yAt(x0), y1 = yAt(x1), q4 = (xa, xb, za, zb, col) => poly([proj(xa, lerp(y0, y1, (xa - x0) / (x1 - x0)), za), proj(xb, lerp(y0, y1, (xb - x0) / (x1 - x0)), za),
      proj(xb, lerp(y0, y1, (xb - x0) / (x1 - x0)), zb), proj(xa, lerp(y0, y1, (xa - x0) / (x1 - x0)), zb)], col);
    q4(x0 - 0.35, x1 + 0.35, 0, 3.1, tn.doorCol);                               // the frame
    q4(x0, x1, 0, 2.6, tn.wallDark);                                             // the corridor behind
    q4(x0 + 0.2, x1 - 0.2, 0.2, 2.45, tn.light);                                 // its light
    if (tn.door === "green-doors") { q4(x0 - 0.05, x0 + 0.35, 0, 2.6, tn.doorCol); q4(x1 - 0.35, x1 + 0.05, 0, 2.6, tn.doorCol); }   // the open doors
    if (tn.door === "blue-mouth") q4(x0 - 0.35, x1 + 0.35, 3.25, 4.0, shade(tn.doorCol, 0.35));   // the LED board over the mouth (no letters, KYL-21)
    if (tn.door === "ring") q4(x0 - 0.5, x1 + 0.5, 3.0, 3.25, tn.doorCol);                        // the ring portal's top (s10 01:33)
  }

  /* ---------- shot A: the corridor ---------- */
  function corridor(items, t, dt) {
    const tn = C.v.tunnel, W = 1.5, Hc = 2.7, you = place("you", u => ({ x: 0.15, y: 8 - 1.35 * u }), t, dt, { bag: C.bag.bag, waveHand: C.bag.wave, wave: 0 });
    const cy = you.y - 3.3; cam(0.2, cy, 1.55, 1.15, BH * 0.4);
    const y0 = cy + 0.5, yE = cy + 40, P = (x, y, z) => proj(x, y, z);
    b.fillStyle = tn.wallDark; b.fillRect(0, 0, BW, BH);                                   // the corridor goes on into the building
    poly([P(-W, y0, 0), P(W, y0, 0), P(W, yE, 0), P(-W, yE, 0)], tn.floor);
    if (C.floorKey !== tn.floor) {                                              // once per venue, not per frame
      C.floorKey = tn.floor;
      C.runner = shade(tn.floor, 0.16); C.edge = shade(tn.floor, 0.38); C.seam = shade(tn.floor, 0.55);
    }
    const yFar = cy + 26;
    ground(-0.58, y0, 0.58, yFar, C.runner);                                    // runner carpet, world-locked
    ground(-0.66, y0, -0.58, yFar, C.edge); ground(0.58, y0, 0.66, yFar, C.edge);
    for (let y = Math.floor(y0 / 0.32) * 0.32; y < yFar; y += 0.32) ground(-0.66, y, 0.66, y + 0.028, C.seam);
    poly([P(-W, y0, Hc), P(W, y0, Hc), P(W, yE, Hc), P(-W, yE, Hc)], tn.ceil);
    for (const X of [-W, W]) poly([P(X, y0, 0), P(X, yE, 0), P(X, yE, Hc), P(X, y0, Hc)], X < 0 ? tn.wall : shade(tn.wall, -0.12));
    const from = Math.floor(y0), sx = X => X < 0 ? 1 : -1;
    for (let y = from; y < cy + 26; y += 1) {                                             // deco per venue (WalkOnData tunnel.deco)
      if (y < y0) continue;
      for (const X of [-W + 0.01, W - 0.01]) {
        const wall = (ya, yb, za, zb, col) => poly([P(X, ya, za), P(X, yb, za), P(X, yb, zb), P(X, ya, zb)], col);
        if (tn.deco === "frames" && y % 3 === 0) { wall(y, y + 1.0, 1.2, 1.9, tn.decoA); wall(y + 0.08, y + 0.92, 1.28, 1.82, tn.decoB); }
        if (tn.deco === "photos" && y % 2 === 0) { wall(y, y + 1.2, 1.05, 2.0, tn.decoA); wall(y + 0.1, y + 1.1, 1.13, 1.92, tn.decoB); wall(y + 0.45, y + 0.75, 1.3, 1.75, shade(tn.decoA, -0.35)); }
        if (tn.deco === "streaks") { wall(y, y + 1, 2.05, 2.12, tn.decoA); wall(y, y + 1, 0.3, 0.34, tn.decoB); if (y % 4 === 0) wall(y, y + 0.12, 0.34, 2.05, tn.decoA); }
        if (tn.deco === "led") { const on = ((y + Math.floor(t * 3)) % 3 + 3) % 3 === 0; wall(y, y + 0.96, 0.25, 2.5, on ? tn.decoA : shade(tn.wall, 0.15)); if (on) wall(y + 0.2, y + 0.76, 1.1, 1.5, tn.decoB); }
      }
      if (y % 2 === 0) poly([P(-0.25, y, Hc - 0.01), P(0.25, y, Hc - 0.01), P(0.25, y + 1.0, Hc - 0.01), P(-0.25, y + 1.0, Hc - 0.01)], tn.light);   // strip lights
    }
    actx.setTransform(1, 0, 0, 1, 0, 0); actx.clearRect(0, 0, abuf.width, abuf.height); actx.setTransform(AS, 0, 0, AS, 0, 0); b = actx;
    pro(items, "you", "front", you);
    const esc = C.v.escort.who;                                                            // who walks with you (WalkOnData escort)
    if (esc === "security") ext(items, "security", "front", place("security", u => ({ x: -0.85, y: 8 - 1.35 * u - 0.7 }), t, dt, {}));
    if (esc === "ballkid-ahead") ext(items, "kid", "front", place("kid", u => ({ x: -0.8, y: 8 - 1.35 * u - 0.9 }), t, dt, {}));
    if (tn.guards > 0) ext(items, "guard0", "front", stand("guard0", W - 0.35, 0.6, dt, { other: "front" }));
    if (tn.guards > 1) ext(items, "guard1", "front", stand("guard1", -W + 0.35, -1.0, dt, { other: "front" }));
  }

  /* ---------- the bowl (shots B-F) ---------- */
  function bowl(items, t, dt, shot) {
    const v = C.v, k = C.bag, pw = { bag: k.bag, waveHand: k.wave };
    if (shot === "B" || shot === "W" || shot === "M" || shot === "V") {                    // EMERGE, WAVE, MID, WIDE (mirrored: your door at -x, +y)
      const path = u => walk([[4.6, -3.55, 19.2], [8.4, -4.4, 14.4]], u);
      const here = path(t);
      const wave = clamp01((t - 6.5) / 0.3) * clamp01((8.4 - t) / 0.3);
      const you = place("you", path, t, dt, { ...pw, wave });
      // B and W hold the player about 10.6 m off the lens at zoom 2.35, which is ~40% of
      // the frame for a ~1.9 m pro (screen height = stature × 0.95 × zoom / distance).
      // M is head to mid-thigh, the player on the left third. V is the wide bowl.
      let cx = here.x + 1.25, cy = here.y - 10.6, ch = 1.5, zoom = 2.35, hz = BH * 0.55;
      if (shot === "M") { cx = you.x + 0.22; cy = you.y - 4.1; ch = 1.35; zoom = 2.8; hz = BH * 0.50; }
      if (shot === "V") { cx = -1.2; cy = 3.4; ch = 2.4; zoom = 1.15; hz = BH * 0.5; }
      cam(cx, cy, ch, zoom, hz);
      drawCourt(); mouth(-4.4, -2.75); startActors();
      pro(items, "you", "front", you);
      if (v.ballKids.walkOn === "behind") { ext(items, "kid", "front", place("kid", u => { const p = path(u - 1.4); return { x: p.x + 0.5, y: p.y + 0.6 }; }, t, dt, {}));   // behind him: never in front of the hands
                                            ext(items, "kid2", "front", place("kid2", u => { const p = path(u - 1.9); return { x: p.x - 0.2, y: p.y + 0.9 }; }, t, dt, {})); }
      const off = k.wave === "right" ? 1 : -1;                                           // screen side away from the waving hand: the kid covered it (Ryan, Dec 27)
      if (v.ballKids.walkOn === "ahead") ext(items, "kid", "front", place("kid", u => { const p = path(u + 0.5); return { x: p.x + off * 1.25, y: p.y }; }, t, dt, {}));
    } else if (shot === "H") {                                                             // HANDS: he straightens his strings (the bag is on the chair behind him)
      const hx = -6.2, hy = 1.9, sg = clamp01((t - 10.15) / 0.12), rightRacket = !HANDEDNESS.lefty(PLAYERS[0].id);
      const push = ease((t - 10.2) / 1.2), k1 = PLAYERS[0].heightM / 1.88; cam(hx + (rightRacket ? 1 : -1) * lerp(0.08, 0.13, push), hy - 1.62, lerp(1.36, 1.29, push) * k1, lerp(1.7, 2.9, push), BH * 0.5);   // it pushes in on the hands
      drawCourt(); startActors(); playerChair(items, -6.75, 2.45, true);
      pro(items, "you", "front", stand("you", hx, hy, dt, { bag: null, waveHand: k.wave, wave: 0, strings: 0.75 + 0.25 * sg }));
    } else if (shot === "C") {                                                             // BENCH: to your chair beside the umpire's
      const chair = { x: -6.75, y: 1.45 }, path = u => walk([[8.4, -5.35, 5.6], [9.65, chair.x + 0.55, chair.y + 0.45]], u);
      const bagDown = clamp01((t - 9.65) / 0.4);
      cam(-5.75, -5.6, 1.75, 1.6, BH * 0.62);
      drawCourt(); startActors();
      umpChair(items, -7.2, 0, t, dt);
      playerChair(items, chair.x, chair.y, bagDown >= 1);
      pro(items, "you", "front", place("you", path, t, dt, { bag: bagDown < 1 ? k.bag : null, waveHand: k.wave, wave: 0 }));
    } else if (shot === "D") {                                                             // COIN TOSS at the net
      const yp = walk([[11.6, -1.8, 2.8], [12.6, -0.55, 0.85]], t), op = walk([[11.6, 2.4, -2.9], [12.6, 0.95, -0.9]], t);
      cam(0.25, -6.6, 1.5, 1.75, BH * 0.5);
      drawCourt(); startActors();
      items.push(actor(0, drawNet));
      pro(items, "you", "front", place("you", () => yp, t, dt, {}));
      pro(items, "opp", "back", place("opp", () => op, t, dt, {}));
      const tosser = C.ex.child ? "child" : "umpire";                                      // the coin-toss child at USO/AO (s1 03:48, s10 03:36)
      ext(items, "umpire", "front", stand("umpire", 0.3, 0.4, dt, {}));
      if (C.ex.guest) ext(items, "guest", "front", stand("guest", -1.75, 0.55, dt, {}));
      if (C.ex.child) ext(items, "child", "front", stand("child", -0.45, 0.4, dt, { raise: t > 12.75 && t < 13.05 ? 1 : 0, raiseHand: "right" }));
      const tb = C.bodies[tosser];
      if (tb && t > 12.9 && t < 13.75) items.push(actor(tb.y - 0.01, () => {                // the coin: up and down, flashing as it spins
        const u = (t - 12.9) / 0.85, z = 1.0 + 4 * 0.75 * u * (1 - u) + (tosser === "child" ? -0.25 : 0);
        const p = proj(tb.x + 0.22, tb.y - 0.05, z), r = Math.max(1 / AS, 0.024 * p.s);
        b.fillStyle = (t * 18 | 0) % 2 ? "#e8d27a" : "#8a7432"; b.fillRect(p.x - r, p.y - r * ((t * 18 | 0) % 2 ? 1 : 0.4), 2 * r, 2 * r * ((t * 18 | 0) % 2 ? 1 : 0.4));
      }));
    } else if (shot === "E") {                                                             // PHOTO: the line-up behind the net
      cam(0, -4.7, 1.35, 1.45, BH * 0.5);
      drawCourt(); startActors();
      items.push(actor(0, drawNet));
      pro(items, "you", "front", stand("you", -0.6, 0.75, dt, {}));
      pro(items, "opp", "front", stand("opp", 0.6, 0.75, dt, {}));
      ext(items, "umpire", "front", stand("umpire", 1.5, 0.85, dt, {}));
      if (C.ex.guest) ext(items, "guest", "front", stand("guest", -1.6, 0.85, dt, {}));
      if (C.ex.child) ext(items, "child", "front", stand("child", 0, 0.5, dt, {}));
    } else { items.push(...officialsItems());                                              // F: FIRST BALL (with the match's officials and courtside: no pop at the hand-off), the real world, ends on the match
      const P0 = C.P0, P1 = C.P1, s = C.server, srv = s === 0 ? P0 : P1;
      const yp = u => walk([[16.4, P0.x * 0.4 + 0.3, -6.6], [19.2, P0.x, P0.y]], u), op = u => walk([[16.4, -0.5, 6.4], [19.6, P1.x, P1.y]], u);
      const crane = ease((t - 19.85) / (T_END - 19.85)), B = broadcast();
      // you serve: low behind your ball kid (over his shoulder). He serves: a long lens from your end on his ball kid and him.
      const start = s === 0 ? { x: P0.x * 0.5 + 0.5, y: -18.4, h: 1.3, zoom: 1, hz: BH * 0.45 } : { x: P1.x * 0.5 - Math.sign(P0.x || 1) * 1.5, y: -13.6, h: 1.6, zoom: 3.6, hz: BH * 0.5 };   // off your path (you walk to the other side)
      cam(lerp(start.x, B.x, crane), lerp(start.y, B.y, crane), lerp(start.h, B.h, crane), lerp(start.zoom, 1, crane), lerp(start.hz, B.hz, crane));
      drawCourt(); startActors();
      items.push(actor(0, drawNet));
      const you = place("you", yp, t, dt, null, 2.8), opp = place("opp", op, t, dt, null, 3.2); you.walkIn = opp.walkIn = 1 - ease((t - 20.2) / 0.6);   // the walk hands over to the match's own ready pose
      pro(items, "you", t < 19.25 ? "front" : "back", you);      // racket in hand
      pro(items, "opp", t < 19.65 ? "back" : "front", opp);
      // THE BALL KID behind the server's baseline (s14: arm snapped up, ball in the open palm; s13: the other hand, WalkOnData feed)
      const kidAt = s === 0 ? { x: 1.9, y: -15.6 } : { x: -1.9, y: 15.6 }, kidOut = s === 0 ? { x: 3.8, y: -17.6 } : { x: -3.8, y: 17.6 };
      const raise = t < 16.9 ? 0 : t < 17.2 ? (t - 16.9) / 0.3 : t < 19.0 ? 1 : clamp01(1 - (t - 19.0) / 0.25);
      const kid = place("kid", u => u < 20.2 ? kidAt : walk([[20.2, kidAt.x, kidAt.y], [21.0, kidOut.x, kidOut.y]], u), t, dt,
                        { raise, raiseHand: "right", other: v.feed.other });
      ext(items, "kid", s === 0 ? "back" : "front", kid);
      const Hk = 1.45, hand = { x: kidAt.x + (s === 0 ? 1 : -1) * 0.12 * Hk, y: kidAt.y, z: 1.27 * Hk + 0.05 };   // the palm (carryPose lift)
      const rel = { x: kidAt.x + (s === 0 ? 0.25 : -0.25), y: kidAt.y, z: 0.85 }, end = { x: srv.x + 0.35, y: srv.y, z: 1.0 };   // end = resetPositions' ball
      const mid = { x: lerp(rel.x, end.x, 0.55), y: lerp(rel.y, end.y, 0.55) };
      let bp = null;
      if (t < 19.0) bp = { x: hand.x, y: hand.y, z: lerp(0.95, hand.z, raise) };
      else if (t < 19.3) { const u = (t - 19.0) / 0.3; bp = { x: lerp(hand.x, rel.x, u), y: hand.y, z: lerp(hand.z, rel.z, u) }; }
      else if (t < 19.75) { const u = (t - 19.3) / 0.45, T = 0.45, vz = (0 - rel.z + 4.905 * T * T) / T; bp = { x: lerp(rel.x, mid.x, u), y: lerp(rel.y, mid.y, u), z: Math.max(0, rel.z + vz * u * T - 4.905 * (u * T) ** 2) }; }   // one bounce (g = 9.81)
      else if (t < 20.15) { const u = (t - 19.75) / 0.4, T = 0.4, vz = (end.z + 4.905 * T * T) / T; bp = { x: lerp(mid.x, end.x, u), y: lerp(mid.y, end.y, u), z: vz * u * T - 4.905 * (u * T) ** 2 }; }
      else bp = end;
      const bb = C.ball || (C.ball = { x: 0, y: 0, z: 0 }); Object.assign(bb, bp);
      items.push(actor(bb.y - 0.01, () => { if (bb.y + CAM_BACK > 0.9) drawBall(bb); }));
    }
  }
  function startActors() {
    actx.setTransform(1, 0, 0, 1, 0, 0); actx.clearRect(0, 0, abuf.width, abuf.height); actx.setTransform(AS, 0, 0, AS, 0, 0); actx.imageSmoothingEnabled = false;
    b = actx; drawWalls(); drawCourtLines();
  }

  /* ---------- one frame ---------- */
  function render(t, conf, ctx) {
    if (!C || C.conf !== conf) begin(conf);
    const dt = C.last < 0 ? 0 : Math.max(0, Math.min(0.1, t - C.last)); C.last = t;
    const shot = shotAt(t).id, items = [];
    C.shot = shot;
    if (shot === "P" && C.portrait === undefined) C.portrait = photo();         // decided on the close-up's first picture, so a slow photo never pops in halfway
    const portrait = shot === "P" && C.portrait;
    b = bMain; bMain.setTransform(1, 0, 0, 1, 0, 0); bMain.imageSmoothingEnabled = false;
    if (!portrait) {
      if (shot === "A" || shot === "P") corridor(items, t, dt); else bowl(items, t, dt, shot);
      items.sort((a, c) => c.y - a.y).forEach(it => it.draw());
    }
    b = bMain;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    if (!portrait && shot === "P") ctx.filter = "blur(8px)";
    if (!portrait && shot !== "P" && shot !== "A") presentScene(true);       // the match's own last step (grade, dust in the light): no jump at the hand-off
    else { if (!portrait) ctx.drawImage(buf, 0, 0, canvas.width, canvas.height); if (shot !== "P") ctx.drawImage(abuf, 0, 0, canvas.width, canvas.height); }   // the close-up hides the walker; the portrait covers the frame
    if (!portrait && shot === "P") ctx.filter = "none";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shot !== "A" && shot !== "P") drawSunlight();
    if (portrait) {
      // The photo is smaller than the frame so the cap and the chin both sit inside it.
      // The frame is filled with the photo's own navy, then the lower chest fades into that
      // navy, so the source's bottom crop never draws a line.
      const navy = portrait._navy || "#010916";
      ctx.fillStyle = navy;
      ctx.fillRect(0, 0, cssW, cssH);
      let dh = cssH * 0.78, dw = dh * portrait.width / portrait.height;
      if (dw > cssW * 0.92) { dw = cssW * 0.92; dh = dw * portrait.height / portrait.width; }
      const dx = (cssW - dw) / 2, dy = cssH * 0.05;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(portrait, dx, dy, dw, dh);
      if (portrait._fh !== cssH || portrait._fn !== navy) {
        portrait._fh = cssH; portrait._fn = navy;
        portrait._fade = ctx.createLinearGradient(0, dy + dh * 0.94, 0, dy + dh);
        portrait._fade.addColorStop(0, "rgba(0,0,0,0)");
        portrait._fade.addColorStop(1, navy);
      }
      ctx.fillStyle = portrait._fade;
      ctx.fillRect(0, 0, cssW, cssH);
    }
    if (shot === "P" || shot === "M") {
      const bar = lowerThird(PLAYERS[0]);
      if (bar) {
        const dw = Math.min(cssW * 0.42, 480), dh = dw * bar.height / bar.width;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(bar, cssW * 0.045, cssH - dh - cssH * 0.045, dw, dh);
        ctx.imageSmoothingEnabled = false;
      }
    }
    // the light at the door: the corridor whites out as the camera backs into the bowl, and the bowl comes up out of it
    const wash = shot === "A" ? clamp01((t - 2.2) / 0.3) * 0.35 : shot === "B" ? clamp01(1 - (t - 4.6) / 0.35) * 0.9 : 0;
    if (wash > 0) { ctx.fillStyle = C.v.tunnel.light; ctx.globalAlpha = wash; ctx.fillRect(0, 0, cssW, cssH); ctx.globalAlpha = 1; }
    const dip = cutDip(t);
    if (dip > 0) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = dip; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, cssW, cssH);
      ctx.restore();
    }
  }
  /* Leave the match's camera exactly where the match wants it (end or skip). */
  function finish() {
    F = baseF(); const B = broadcast(); camMode = "broadcast"; CAM_X = B.x; CAM_BACK = -B.y; CAM_H = B.h; HZ = B.hz; b = bMain; C = null;
  }
  root.WalkOnScene = { render, finish, begin, SHOTS, shotAt: t => shotAt(t).id, state: () => C };
})(typeof window !== "undefined" ? window : globalThis);
